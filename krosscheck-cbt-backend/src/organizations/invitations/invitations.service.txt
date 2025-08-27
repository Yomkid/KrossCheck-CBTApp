import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { MailService } from '../../mail/mail.service';
import { InviteUserDto } from '../dto/invite-user';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

@Injectable()
export class OrganizationInvitationsService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private auditLogs: AuditLogsService,
  ) {}

  private async ensureIsOrgAdminOrOwner(orgId: string, actorId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { orgId, userId: actorId, status: 'ACTIVE' },
      include: { role: true },
    });
    if (!membership) throw new ForbiddenException('Not a member of this organization');
    const roleName = membership.role?.name;
    if (!['Owner', 'Admin'].includes(roleName)) {
      throw new ForbiddenException('Only Owner or Admin can perform this action');
    }
    return true;
  }

  async invite(orgId: string, inviterId: string, dto: InviteUserDto, req?: any) {
    await this.ensureIsOrgAdminOrOwner(orgId, inviterId);

    const roleId = dto.roleId ?? (
      (await this.prisma.role.findFirst({ where: { orgId, name: 'Member' } }))?.id
    );

    if (!roleId) throw new BadRequestException('Role not found; provide roleId or ensure Member role exists');

    // generate a secure random token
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

    // send email (best-effort)
    const inviter = await this.prisma.user.findUnique({ where: { id: inviterId } });
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    await this.mail.sendOrgInvite(dto.email, token, {
      orgName: (await this.prisma.organization.findUnique({ where: { id: orgId } }))?.name ?? 'Organization',
      inviterName: inviter ? `${inviter.firstName ?? ''} ${inviter.lastName ?? ''}`.trim() : undefined,
      roleName: role?.name,
    });

    await this.auditLogs.log({
      orgId,
      userId: inviterId,
      action: 'INVITE_CREATED',
      entityType: 'OrganizationInvitation',
      entityId: invitation.id,
      entityName: dto.email,
      metadata: { roleId, expiresAt: expiresAt.toISOString() },
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: false,
      mail: false,
    });

    // Do not return token in production; return for testing or admin UX
    return { id: invitation.id, email: invitation.email, expiresAt, token };
  }

  async accept(token: string, userId: string, req?: any) {
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { token },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.status !== 'PENDING') throw new BadRequestException('Invitation not pending');
    if (invitation.expiresAt && invitation.expiresAt < new Date()) {
      await this.prisma.organizationInvitation.update({ where: { id: invitation.id }, data: { status: 'EXPIRED' } });
      throw new BadRequestException('Invitation expired');
    }

    // ensure invited email matches user's email (recommended). If not matching, you may allow but verify.
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException('This invitation was sent to a different email address');
    }

    // create membership inside a transaction
    const membership = await this.prisma.$transaction(async (tx) => {
      // ensure no duplicate membership
      const existing = await tx.membership.findUnique({ where: { userId_orgId: { userId, orgId: invitation.orgId } } }).catch(() => null);
      if (existing) {
        // mark invitation accepted but don't create duplicate
        await tx.organizationInvitation.update({ where: { id: invitation.id }, data: { status: 'ACCEPTED' } });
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
      const m = await tx.membership.create({
        data: membershipData,
      });

      await tx.organizationInvitation.update({ where: { id: invitation.id }, data: { status: 'ACCEPTED' } });
      return m;
    });

    await this.auditLogs.log({
      orgId: invitation.orgId,
      userId,
      action: 'INVITE_ACCEPTED',
      entityType: 'OrganizationInvitation',
      entityId: invitation.id,
      entityName: user.email,
      metadata: {},
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: true,
      mail: false,
    });

    // optionally send notification to inviter or org admins

    return membership;
  }

  async cancelInvitation(orgId: string, inviterId: string, invitationId: string) {
    await this.ensureIsOrgAdminOrOwner(orgId, inviterId);
    const inv = await this.prisma.organizationInvitation.findUnique({ where: { id: invitationId } });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.status !== 'PENDING') throw new BadRequestException('Only pending invites can be cancelled');

    await this.prisma.organizationInvitation.update({ where: { id: invitationId }, data: { status: 'CANCELLED' } });

    await this.auditLogs.log({
      orgId,
      userId: inviterId,
      action: 'INVITE_CANCELLED',
      entityType: 'OrganizationInvitation',
      entityId: invitationId,
      entityName: inv.email,
      metadata: {},
      ipAddress: undefined,
      userAgent: 'SYSTEM',
      notify: false,
      mail: false,
    });

    return { success: true };
  }
}
