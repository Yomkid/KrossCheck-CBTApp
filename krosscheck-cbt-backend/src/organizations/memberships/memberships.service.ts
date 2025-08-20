import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class MembershipsService {
  constructor(private prisma: PrismaService, private auditLogs: AuditLogsService) {}

  async listMembers(orgId: string) {
    return this.prisma.membership.findMany({
      where: { orgId, status: 'ACTIVE' },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } }, role: true },
    });
  }

  private async ensureIsOrgAdminOrOwner(orgId: string, actorId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { orgId, userId: actorId, status: 'ACTIVE' },
      include: { role: true },
    });
    if (!membership) throw new ForbiddenException('Not a member');
    if (!['Owner', 'Admin'].includes(membership.role?.name)) throw new ForbiddenException('Only Owner or Admin');
    return true;
  }

  async changeMemberRole(orgId: string, actorId: string, memberId: string, newRoleId: string, req?: any) {
    await this.ensureIsOrgAdminOrOwner(orgId, actorId);
    const member = await this.prisma.membership.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Membership not found');
    const role = await this.prisma.role.findUnique({ where: { id: newRoleId } });
    if (!role || role.orgId !== orgId) throw new BadRequestException('Invalid role for this organization');

    await this.prisma.membership.update({ where: { id: memberId }, data: { roleId: newRoleId } });

    await this.auditLogs.log({
      orgId,
      userId: actorId,
      action: 'MEMBER_ROLE_CHANGED',
      entityType: 'Membership',
      entityId: memberId,
      entityName: `${member.userId}`,
      metadata: { newRoleId },
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: true,
      mail: false,
    });

    return { success: true };
  }

  async removeMember(orgId: string, actorId: string, memberId: string, req?: any) {
    await this.ensureIsOrgAdminOrOwner(orgId, actorId);
    const member = await this.prisma.membership.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundException('Membership not found');

    await this.prisma.membership.delete({ where: { id: memberId } });

    await this.auditLogs.log({
      orgId,
      userId: actorId,
      action: 'MEMBER_REMOVED',
      entityType: 'Membership',
      entityId: memberId,
      entityName: `${member.userId}`,
      metadata: {},
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: true,
      mail: false,
    });

    return { success: true };
  }

  async leaveOrg(orgId: string, userId: string, req?: any) {
    const membership = await this.prisma.membership.findFirst({ where: { orgId, userId } });
    if (!membership) throw new NotFoundException('Membership not found');

    // if user is owner - you may want to block leaving if they are sole owner
    const role = await this.prisma.role.findUnique({ where: { id: membership.roleId } });
    if (role?.name === 'Owner') {
      const owners = await this.prisma.membership.count({
        where: { orgId, role: { name: 'Owner' }, status: 'ACTIVE' },
      });
      if (owners <= 1) throw new BadRequestException('Transfer ownership before leaving');
    }

    await this.prisma.membership.delete({ where: { id: membership.id } });

    await this.auditLogs.log({
      orgId,
      userId,
      action: 'MEMBER_LEFT',
      entityType: 'Membership',
      entityId: membership.id,
      entityName: `${userId}`,
      metadata: {},
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: false,
      mail: false,
    });

    return { success: true };
  }
}
