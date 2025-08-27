// src/roles/role.service.ts
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/audit-logs/audit-logs.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RoleService {
  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
  ) {}

  async createRole(orgId: string, dto: CreateRoleDto, userId: string) {
    const existing = await this.prisma.role.findFirst({
      where: { orgId, name: dto.name },
    });
    if (existing) {
      throw new BadRequestException(`Role '${dto.name}' already exists in this org`);
    }

    const createdRole = await this.prisma.role.create({
      data: { ...dto, orgId },
    });

    await this.auditLogs.log({
      orgId,
      userId,
      action: 'ROLE_CREATED',
      entityType: 'Role',
      entityId: createdRole.id,
      entityName: createdRole.name,
      metadata: { dto },
    });

    return createdRole;
  }

  async listRoles(orgId: string) {
    return this.prisma.role.findMany({
      where: { orgId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateRole(orgId: string, roleId: string, dto: UpdateRoleDto, userId: string) {
    const role = await this.prisma.role.findFirst({ where: { id: roleId, orgId } });
    if (!role) throw new NotFoundException('Role not found in this org');

    const updated = await this.prisma.role.update({
      where: { id: roleId },
      data: dto,
    });

    await this.auditLogs.log({
      orgId,
      userId,
      action: 'ROLE_UPDATED',
      entityType: 'Role',
      entityId: role.id,
      entityName: role.name,
      metadata: { before: role, after: updated },
    });

    return updated;
  }

  async deleteRole(orgId: string, roleId: string, userId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, orgId },
      include: { memberships: true },
    });
    if (!role) throw new NotFoundException('Role not found in this org');

    if (role.memberships.length > 0) {
      throw new BadRequestException('Cannot delete role in use by members');
    }

    await this.prisma.role.delete({ where: { id: roleId } });

    await this.auditLogs.log({
      orgId,
      userId,
      action: 'ROLE_DELETED',
      entityType: 'Role',
      entityId: role.id,
      entityName: role.name,
      metadata: { name: role.name },
    });

    return { success: true };
  }
}
