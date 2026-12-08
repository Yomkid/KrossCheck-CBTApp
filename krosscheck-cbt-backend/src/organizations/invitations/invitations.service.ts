import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { MailService } from '../../mail/mail.service';
import { InviteUserDto } from '../dto/invite-user';
import { EntitlementsService } from '../../entitlements/entitlements.service';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';


@Injectable()
export class OrganizationInvitationsService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private auditLogs: AuditLogsService,
    private entitlementsService: EntitlementsService,
  ) { }

  /** Cancel by invitationId only (simpler controller use) */
  async cancelInvitationById(invitationId: string, actorId: string) {
    // orgId is not known here, so look up by id only. Authorization and
    // org scoping are enforced inside cancelInvitation().
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { id: invitationId },
    });

    if (!invitation) throw new NotFoundException('Invitation not found');

    return this.cancelInvitation(invitation.orgId, actorId, invitationId);
  }

  /** ✅ Ensure the actor is Admin/Owner of an org */
  private async ensureIsOrgAdminOrOwner(orgId: string, actorId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, isSystem: true },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    if (org.isSystem) {
      throw new ForbiddenException(
        'Invitations are not available for the System Platform organization',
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

    const permissionNames = new Set(
      membership.role.rolePermissions.map(
        (rp) => rp.permission.name,
      ),
    );

    if (
      !permissionNames.has('MEMBER_INVITE') &&
      !permissionNames.has('MEMBER_MANAGE')
    ) {
      throw new ForbiddenException(
        'You do not have permission to manage organization invitations',
      );
    }

    return {
      isOwner:
        membership.role.isSystem === true &&
        membership.role.name?.toUpperCase() === 'OWNER',
    };
  }



  /** ✅ Invite user into org */
  async invite(orgId: string, inviterId: string, dto: InviteUserDto, req?: any) {
    const inviter = await this.ensureIsOrgAdminOrOwner(
      orgId,
      inviterId,
    );

    const roleId =
      dto.roleId ??
      (
        await this.prisma.role.findFirst({
          where: { orgId, name: 'Member' },
          select: { id: true },
        })
      )?.id;

    if (!roleId) {
      throw new BadRequestException(
        'Role not found. Provide a valid roleId or ensure a Member role exists',
      );
    }

    const role = await this.prisma.role.findFirst({
      where: { id: roleId, orgId },
      select: {
        id: true,
        name: true,
        isSystem: true,
      },
    });

    if (!role) {
      throw new BadRequestException(
        'The selected role does not belong to this organization',
      );
    }

    if (
      role.isSystem &&
      role.name?.toUpperCase() === 'OWNER' &&
      !inviter.isOwner
    ) {
      throw new ForbiddenException(
        'Only an existing Owner can invite another Owner',
      );
    }

    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { name: true },
    });

    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

    const invitation = await this.prisma.organizationInvitation.create({
      data: {
        orgId,
        invitedBy: inviterId,
        email: dto.email.toLowerCase(),
        token,
        roleId,
        status: 'PENDING',
        expiresAt,
      },
    });

    // Renamed from `inviter` to avoid redeclaring the permission result above
    const inviterUser = await this.prisma.user.findUnique({
      where: { id: inviterId },
    });

    await this.mail.sendOrgInvite(dto.email, token, {
      orgName: org?.name ?? 'Organization',
      inviterName: inviterUser
        ? `${inviterUser.firstName ?? ''} ${inviterUser.lastName ?? ''}`.trim()
        : undefined,
      roleName: role.name,
    });

    await this.auditLogs.log({
      orgId,
      userId: inviterId,
      action: 'INVITE_CREATED',
      entityType: 'OrganizationInvitation',
      entityId: invitation.id,
      entityName: dto.email,
      metadata: { roleId, expiresAt: expiresAt.toISOString() },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
    });

    return {
      id: invitation.id,
      email: invitation.email,
      expiresAt,
      token: process.env.NODE_ENV === 'development' ? token : undefined,
    };
  }



  /** ✅ Accept invitation */
  async accept(token: string, userId: string, req?: any) {
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { token },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== 'PENDING') {
      throw new BadRequestException('Invitation is not pending');
    }

    if (invitation.expiresAt && invitation.expiresAt < new Date()) {
      await this.prisma.organizationInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invitation expired');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException(
        'This invitation was sent to a different email address',
      );
    }

    if (!invitation.roleId) {
      throw new BadRequestException('Invitation has no assigned role');
    }

    let membership: any;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        membership = await this.prisma.$transaction(async (tx) => {
      // Atomically claim the invitation. If another request already claimed
      // it (or it expired/cancelled), count will be 0 and we abort.
      const now = new Date();

      const claimed = await tx.organizationInvitation.updateMany({
        where: {
          id: invitation.id,
          status: 'PENDING',
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: now } },
          ],
        },
        data: {
          status: 'ACCEPTED',
        },
      });

      if (claimed.count !== 1) {
        throw new BadRequestException(
          'Invitation is no longer valid or has already been accepted',
        );
      }

      const currentInvitation =
        await tx.organizationInvitation.findUnique({
          where: { id: invitation.id },
        });

      if (!currentInvitation) {
        throw new NotFoundException('Invitation not found');
      }

      const org = await tx.organization.findUnique({
        where: { id: currentInvitation.orgId },
        select: { id: true, isSystem: true },
      });

      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      if (org.isSystem) {
        throw new ForbiddenException(
          'System Platform invitations cannot be accepted',
        );
      }

      const role = await tx.role.findFirst({
        where: {
          id: currentInvitation.roleId!,
          orgId: currentInvitation.orgId,
        },
        select: { id: true },
      });

      if (!role) {
        throw new ForbiddenException(
          'The invitation role is invalid for this organization',
        );
      }

      const existing = await tx.membership.findUnique({
        where: {
          userId_orgId: {
            userId,
            orgId: currentInvitation.orgId,
          },
        },
        include: { role: true },
      });

      if (existing) {
        if (existing.status !== 'ACTIVE') {
          throw new ForbiddenException(
            'An inactive membership already exists. Contact the organization administrator.',
          );
        }

        if (!existing.role || existing.role.orgId !== existing.orgId) {
          throw new ForbiddenException(
            'The existing membership has an invalid organisation role',
          );
        }

        // Invitation already claimed above.
        return existing;
      }

      // Count and enforce the seat limit inside the serializable
      // transaction so concurrent invitation acceptances cannot
      // both consume the same remaining seat.
      const currentMemberCount = await tx.membership.count({
        where: {
          orgId: currentInvitation.orgId,
          status: 'ACTIVE',
        },
      });

      await this.entitlementsService.assertWithinLimit(
        {
          orgId: currentInvitation.orgId,
          productKey: 'PLATFORM_ORG',
        },
        'maxStaff',
        currentMemberCount,
      );

      const newMembership = await tx.membership.create({
        data: {
          userId,
          orgId: currentInvitation.orgId,
          roleId: role.id,
          status: 'ACTIVE',
          isDefault: false,
          joinedAt: new Date(),
          invitedBy: currentInvitation.invitedBy,
          invitedEmail: currentInvitation.email,
        },
      });

      // Invitation already claimed above.
      return newMembership;
        }, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });

        break;
      } catch (error) {
        if ((error as any)?.code !== 'P2034') {
          throw error;
        }

        if (attempt === 3) {
          throw new ConflictException(
            'Another invitation is being accepted. Please try again.',
          );
        }
      }
    }

    if (!membership) {
      throw new ConflictException(
        'Invitation acceptance could not be completed. Please try again.',
      );
    }

    await this.auditLogs.log({
      orgId: invitation.orgId,
      userId,
      action: 'INVITE_ACCEPTED',
      entityType: 'OrganizationInvitation',
      entityId: invitation.id,
      entityName: user.email,
      metadata: {},
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: true,
    });

    return membership;
  }



  /** ✅ Cancel pending invitation */
  async cancelInvitation(orgId: string, actorId: string, invitationId: string) {
    await this.ensureIsOrgAdminOrOwner(orgId, actorId);

    const invitation = await this.prisma.organizationInvitation.findFirst({
      where: {
        id: invitationId,
        orgId,
      },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.status !== 'PENDING')
      throw new BadRequestException('Only pending invites can be cancelled');

    const cancelled = await this.prisma.organizationInvitation.updateMany({
      where: {
        id: invitationId,
        orgId,
        status: 'PENDING',
      },
      data: {
        status: 'CANCELLED',
      },
    });

    if (cancelled.count !== 1) {
      throw new BadRequestException(
        'Invitation is no longer pending or has already been cancelled',
      );
    }

    await this.auditLogs.log({
      orgId,
      userId: actorId,
      action: 'INVITE_CANCELLED',
      entityType: 'OrganizationInvitation',
      entityId: invitationId,
      entityName: invitation.email,
      metadata: {},
      notify: false,
    });

    return { success: true };
  }

  /** ✅ List invitations in org (optional) */
  async list(orgId: string, actorId: string) {
    await this.ensureIsOrgAdminOrOwner(orgId, actorId);
    return this.prisma.organizationInvitation.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
    });
  }
}