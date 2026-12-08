import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/audit-logs/audit-logs.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RoleService {
  private readonly reservedRoleNames = new Set([
    'OWNER',
    'ADMIN',
    'MEMBER',
  ]);

  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
  ) {}

  private normalizeRoleName(name: string): string {
    return name.trim().toUpperCase();
  }

  private isReservedRoleName(name: string): boolean {
    return this.reservedRoleNames.has(
      this.normalizeRoleName(name),
    );
  }

  private async assertTenantOrganization(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, isSystem: true },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    if (org.isSystem) {
      throw new ForbiddenException(
        'System Platform roles cannot be changed through organization role management',
      );
    }
  }

  async createRole(
    orgId: string,
    dto: CreateRoleDto,
    userId: string,
  ) {
    await this.assertTenantOrganization(orgId);

    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Role name is required');
    }

    if (this.isReservedRoleName(name)) {
      throw new BadRequestException(
        'This role name is reserved for a system-defined organization role',
      );
    }

    const existing = await this.prisma.role.findFirst({
      where: {
        orgId,
        name: { equals: name, mode: 'insensitive' },
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Role '${name}' already exists in this organization`,
      );
    }

    const createdRole = await this.prisma.role.create({
      data: {
        ...dto,
        name,
        orgId,
        isSystem: false,
      },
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
    await this.assertTenantOrganization(orgId);

    return this.prisma.role.findMany({
      where: { orgId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateRole(
    orgId: string,
    roleId: string,
    dto: UpdateRoleDto,
    userId: string,
  ) {
    await this.assertTenantOrganization(orgId);

    const role = await this.prisma.role.findFirst({
      where: { id: roleId, orgId },
    });

    if (!role) {
      throw new NotFoundException('Role not found in this organization');
    }

    if (role.isSystem) {
      throw new ForbiddenException(
        'System-defined organization roles cannot be modified',
      );
    }

    if (dto.name !== undefined) {
      const name = dto.name.trim();

      if (!name) {
        throw new BadRequestException('Role name is required');
      }

      if (this.isReservedRoleName(name)) {
        throw new BadRequestException(
          'This role name is reserved for a system-defined organization role',
        );
      }

      const existing = await this.prisma.role.findFirst({
        where: {
          orgId,
          id: { not: roleId },
          name: { equals: name, mode: 'insensitive' },
        },
      });

      if (existing) {
        throw new BadRequestException(
          `Role '${name}' already exists in this organization`,
        );
      }

      dto = { ...dto, name };
    }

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

  async deleteRole(
    orgId: string,
    roleId: string,
    userId: string,
  ) {
    await this.assertTenantOrganization(orgId);

    const role = await this.prisma.role.findFirst({
      where: { id: roleId, orgId },
      include: { memberships: true },
    });

    if (!role) {
      throw new NotFoundException('Role not found in this organization');
    }

    if (role.isSystem) {
      throw new ForbiddenException(
        'System-defined organization roles cannot be deleted',
      );
    }

    if (role.memberships.length > 0) {
      throw new BadRequestException(
        'Cannot delete a role that is assigned to members',
      );
    }

    await this.prisma.role.delete({
      where: { id: roleId },
    });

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
