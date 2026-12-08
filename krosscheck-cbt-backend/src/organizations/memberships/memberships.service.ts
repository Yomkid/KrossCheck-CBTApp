import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class MembershipsService {
  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
  ) { }

  private isOwnerRole(role?: {
    name?: string | null;
    isSystem?: boolean;
  } | null): boolean {
    return (
      role?.isSystem === true &&
      role.name?.toUpperCase() === 'OWNER'
    );
  }

  private async ensureIsOrgAdminOrOwner(
    orgId: string,
    actorId: string,
  ) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, isSystem: true },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    if (org.isSystem) {
      throw new ForbiddenException(
        'Membership management is not available for the System Platform organization',
      );
    }

    const membership = await this.prisma.membership.findFirst({
      where: {
        orgId,
        userId: actorId,
        status: 'ACTIVE',
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (
      !membership?.role ||
      membership.role.orgId !== orgId
    ) {
      throw new ForbiddenException(
        'You do not have a valid membership in this organization',
      );
    }

    const permissions = new Set(
      membership.role.rolePermissions.map(
        (rp) => rp.permission.name,
      ),
    );

    if (!permissions.has('MEMBER_MANAGE')) {
      throw new ForbiddenException(
        'You do not have permission to manage organization members',
      );
    }

    return {
      isOwner: this.isOwnerRole(membership.role),
    };
  }

  private async ensureAnotherOwnerExists(
    tx: Prisma.TransactionClient,
    orgId: string,
    excludedMembershipId: string,
  ) {
    const ownerCount = await tx.membership.count({
      where: {
        orgId,
        status: 'ACTIVE',
        id: { not: excludedMembershipId },
        role: {
          isSystem: true,
          name: {
            equals: 'OWNER',
            mode: 'insensitive',
          },
        },
      },
    });

    if (ownerCount < 1) {
      throw new BadRequestException(
        'This action would leave the organization without an active Owner. Transfer ownership first.',
      );
    }
  }

  async listMembers(orgId: string, actorId: string) {
    await this.ensureIsOrgAdminOrOwner(orgId, actorId);

    return this.prisma.membership.findMany({
      where: {
        orgId,
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        role: true,
      },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async changeMemberRole(
    orgId: string,
    actorId: string,
    memberId: string,
    newRoleId: string,
    req?: any,
  ) {
    const actor = await this.ensureIsOrgAdminOrOwner(
      orgId,
      actorId,
    );

    const result = await this.prisma.$transaction(
      async (tx) => {
        const member = await tx.membership.findFirst({
          where: {
            id: memberId,
            orgId,
            status: 'ACTIVE',
          },
          include: { role: true },
        });

        if (!member) {
          throw new NotFoundException(
            'Active membership not found in this organization',
          );
        }

        const newRole = await tx.role.findFirst({
          where: {
            id: newRoleId,
            orgId,
          },
        });

        if (!newRole) {
          throw new BadRequestException(
            'Invalid role for this organization',
          );
        }

        const targetIsOwner = this.isOwnerRole(member.role);
        const assigningOwner = this.isOwnerRole(newRole);

        if (
          (targetIsOwner || assigningOwner) &&
          !actor.isOwner
        ) {
          throw new ForbiddenException(
            'Only an existing Owner can assign or modify Owner memberships',
          );
        }

        if (
          targetIsOwner &&
          !assigningOwner
        ) {
          await this.ensureAnotherOwnerExists(
            tx,
            orgId,
            member.id,
          );
        }

        await tx.membership.update({
          where: { id: member.id },
          data: { roleId: newRole.id },
        });

        return {
          member,
          newRole,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    await this.auditLogs.log({
      orgId,
      userId: actorId,
      action: 'MEMBER_ROLE_CHANGED',
      entityType: 'Membership',
      entityId: memberId,
      entityName: memberId,
      metadata: {
        previousRoleId: result.member.roleId,
        newRoleId: result.newRole.id,
      },
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: true,
      mail: false,
    });

    return { success: true };
  }

  async removeMember(
    orgId: string,
    actorId: string,
    memberId: string,
    req?: any,
  ) {
    const actor = await this.ensureIsOrgAdminOrOwner(
      orgId,
      actorId,
    );

    const member = await this.prisma.$transaction(
      async (tx) => {
        const target = await tx.membership.findFirst({
          where: {
            id: memberId,
            orgId,
            status: 'ACTIVE',
          },
          include: { role: true },
        });

        if (!target) {
          throw new NotFoundException(
            'Active membership not found in this organization',
          );
        }

        if (
          this.isOwnerRole(target.role) &&
          !actor.isOwner
        ) {
          throw new ForbiddenException(
            'Only an existing Owner can remove another Owner',
          );
        }

        if (this.isOwnerRole(target.role)) {
          await this.ensureAnotherOwnerExists(
            tx,
            orgId,
            target.id,
          );
        }

        await tx.membership.delete({
          where: { id: target.id },
        });

        return target;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    await this.auditLogs.log({
      orgId,
      userId: actorId,
      action: 'MEMBER_REMOVED',
      entityType: 'Membership',
      entityId: memberId,
      entityName: member.userId,
      metadata: {},
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: true,
      mail: false,
    });

    return { success: true };
  }

  async leaveOrg(
    orgId: string,
    userId: string,
    req?: any,
  ) {
    const membership = await this.prisma.$transaction(
      async (tx) => {
        const current = await tx.membership.findFirst({
          where: {
            orgId,
            userId,
            status: 'ACTIVE',
          },
          include: { role: true },
        });

        if (!current) {
          throw new NotFoundException(
            'Active membership not found',
          );
        }

        if (this.isOwnerRole(current.role)) {
          await this.ensureAnotherOwnerExists(
            tx,
            orgId,
            current.id,
          );
        }

        await tx.membership.delete({
          where: { id: current.id },
        });

        return current;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    await this.auditLogs.log({
      orgId,
      userId,
      action: 'MEMBER_LEFT',
      entityType: 'Membership',
      entityId: membership.id,
      entityName: userId,
      metadata: {},
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: false,
      mail: false,
    });

    return { success: true };
  }
}
