import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { MailService } from '../../mail/mail.service';
import { InviteUserDto } from '../dto/invite-user';
import { EntitlementsService } from '../../entitlements/entitlements.service';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';


@Injectable()
export class OrganizationInvitationsService {
  /** Cancel by invitationId only (simpler controller use) */
  async cancelInvitationById(invitationId: string, actorId: string) {
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { id: invitationId },
    });

    if (!invitation) throw new NotFoundException('Invitation not found');

    return this.cancelInvitation(invitation.orgId, actorId, invitationId);
  }

  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private auditLogs: AuditLogsService,
    private entitlementsService: EntitlementsService,
  ) { }

  /** ✅ Ensure the actor is Admin/Owner of an org */
  private async ensureIsOrgAdminOrOwner(orgId: string, actorId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { orgId, userId: actorId, status: 'ACTIVE' },
      include: { role: true },
    });

    if (!membership) {
      throw new ForbiddenException('Not a member of this organization');
    }

    const roleName = membership.role?.name;
    if (!['Owner', 'Admin'].includes(roleName)) {
      throw new ForbiddenException('Only Owner or Admin can perform this action');
    }
  }

  /** ✅ Invite user into org */
  async invite(orgId: string, inviterId: string, dto: InviteUserDto, req?: any) {
    await this.ensureIsOrgAdminOrOwner(orgId, inviterId);

    // fallback role → Member
    const roleId =
      dto.roleId ??
      (
        await this.prisma.role.findFirst({
          where: { orgId, name: 'Member' },
        })
      )?.id;

    if (!roleId) {
      throw new BadRequestException(
        'Role not found. Provide roleId or ensure a "Member" role exists',
      );
    }

    // generate secure token (48 hex chars)
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 days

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

    // send email (non-blocking)
    const [inviter, role, org] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: inviterId } }),
      this.prisma.role.findUnique({ where: { id: roleId } }),
      this.prisma.organization.findUnique({ where: { id: orgId } }),
    ]);

    const inviteLink = `${process.env.FRONTEND_URL ?? 'http://localhost:3000'}/accept-invite?token=${token}`;

    await this.mail.sendOrgInvite(dto.email, token, {
      orgName: org?.name ?? 'Organization',
      inviterName: inviter
        ? `${inviter.firstName ?? ''} ${inviter.lastName ?? ''}`.trim()
        : undefined,
      roleName: role?.name,
    });


    // audit log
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
      // ⚠️ only return token in dev/testing (hide in prod)
      token: process.env.NODE_ENV === 'development' ? token : undefined,
    };
  }

  /** ✅ Accept invitation */
  async accept(token: string, userId: string, req?: any) {
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { token },
    });

    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.status !== 'PENDING')
      throw new BadRequestException('Invitation is not pending');

    if (invitation.expiresAt && invitation.expiresAt < new Date()) {
      await this.prisma.organizationInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invitation expired');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException(
        'This invitation was sent to a different email address',
      );
    }

    const currentMemberCount = await this.prisma.membership.count({
      where: { orgId: invitation.orgId, status: 'ACTIVE' },
    });
    await this.entitlementsService.assertWithinLimit(
      { orgId: invitation.orgId, productKey: 'PLATFORM_ORG' },
      'maxStaff',
      currentMemberCount,
    );

    const membership = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.membership.findUnique({
        where: { userId_orgId: { userId, orgId: invitation.orgId } },
      });

      if (existing) {
        await tx.organizationInvitation.update({
          where: { id: invitation.id },
          data: { status: 'ACCEPTED' },
        });
        return existing;
      }

      const membershipData: any = {
        userId,
        orgId: invitation.orgId,
        status: 'ACTIVE',
        isDefault: false,
        joinedAt: new Date(),
        invitedBy: invitation.invitedBy,
        invitedEmail: invitation.email,
      };
      if (invitation.roleId) {
        membershipData.roleId = invitation.roleId;
      }
      const newMembership = await tx.membership.create({
        data: membershipData,
      });

      await tx.organizationInvitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED' },
      });

      return newMembership;
    });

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

    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.status !== 'PENDING')
      throw new BadRequestException('Only pending invites can be cancelled');

    await this.prisma.organizationInvitation.update({
      where: { id: invitationId },
      data: { status: 'CANCELLED' },
    });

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
