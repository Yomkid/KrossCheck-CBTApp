// src/organizations/organization.service.ts
import {
  Injectable,
  BadRequestException,
  Logger,
  OnModuleInit,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MailService } from '../mail/mail.service';
import slugify from 'slugify';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { DEFAULT_ORG_ROLES } from '../config/organization';
import { DEFAULT_ROLE_PERMISSION_GRANTS } from '../config/system-permissions.config';
import { Role, Organization } from '@prisma/client';

@Injectable()
export class OrganizationsService implements OnModuleInit {
  private readonly logger = new Logger(OrganizationsService.name);

  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
    private mail: MailService,
  ) { }

  async onModuleInit() {
    const orgs = await this.prisma.organization.findMany({
      select: { id: true, name: true },
    });
    for (const org of orgs) {
      await this.syncDefaultRolesForOrg(org.id);
    }
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private async generateUniqueSlug(name: string) {
    const base = slugify(name, { lower: true, strict: true });
    let slug = base;
    let i = 0;
    while (await this.prisma.organization.findUnique({ where: { slug } })) {
      i++;
      slug = `${base}-${i}`;
      if (i > 1000) throw new Error('Unable to generate unique slug');
    }
    return slug;
  }

  /**
   * Assigns default permissions to a role based on DEFAULT_ROLE_PERMISSION_GRANTS.
   * Pass a Prisma transaction client (tx) when calling inside a $transaction block,
   * otherwise it uses the main prisma client.
   */
  private async assignDefaultPermissionsToRole(
    roleId: string,
    roleName: string,
    tx?: any,
  ) {
    const db = tx ?? this.prisma;
    const grants = DEFAULT_ROLE_PERMISSION_GRANTS[roleName];

    // Role not in the grants config — nothing to do
    if (!grants) return;

    // Fetch all system-level permissions (orgId: null)
    const systemPerms = await db.permission.findMany({
      where: { orgId: null },
    });

    const permsToAssign =
      grants === '*'
        ? systemPerms
        : systemPerms.filter((p: any) =>
          (grants as string[]).includes(p.name),
        );

    for (const perm of permsToAssign) {
      await db.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId, permissionId: perm.id },
        },
        update: {},
        create: { roleId, permissionId: perm.id },
      });
    }

    this.logger.log(
      `  ↳ Assigned ${permsToAssign.length} permissions to role "${roleName}"`,
    );
  }

  // ─── Public methods ─────────────────────────────────────────────────────────

  async getRoles(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, name: true },
    });

    if (!org) throw new BadRequestException('Organization not found');

    return this.prisma.role.findMany({
      where: { orgId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getSystemOrg() {
    return this.prisma.organization.findFirst({
      where: { isSystem: true },
      select: { id: true, name: true, slug: true, isSystem: true },
    });
  }

  async createOrgByUser(
    userId: string,
    dto: CreateOrganizationDto,
    req?: any,
  ): Promise<Organization> {
    const slug = dto.slug ? dto.slug : await this.generateUniqueSlug(dto.name);

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Create the org
      const org = await tx.organization.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description ?? '',
        },
      });

      // 2. Create default roles
      const createdRoles: Role[] = [];
      for (const roleDef of DEFAULT_ORG_ROLES) {
        const createdRole = await tx.role.create({
          data: {
            orgId: org.id,
            name: roleDef.name,
            isSystem: roleDef.isSystem ?? false,
          },
        });
        createdRoles.push(createdRole);
      }

      // 3. Assign permissions to each default role
      for (const role of createdRoles) {
        await this.assignDefaultPermissionsToRole(role.id, role.name, tx);
      }

      // 4. Make the creating user the Owner
      const ownerRole = createdRoles.find((r) => r.name === 'Owner');
      await tx.membership.create({
        data: {
          userId,
          orgId: org.id,
          roleId: ownerRole?.id ?? createdRoles[0].id,
          isDefault: true,
          status: 'ACTIVE',
          joinedAt: new Date(),
        },
      });

      return { org, createdRoles };
    });

    // Audit logs (outside transaction — non-critical)
    await this.auditLogs.log({
      orgId: result.org.id,
      userId,
      action: 'ORG_CREATED',
      entityType: 'Organization',
      entityId: result.org.id,
      entityName: result.org.name,
      metadata: { slug },
      ipAddress: req?.ip || undefined,
      userAgent: req?.headers?.['user-agent'],
      notify: true,
      mail: false,
    });

    for (const role of result.createdRoles) {
      await this.auditLogs.log({
        orgId: result.org.id,
        userId: undefined,
        action: 'ROLE_ADDED',
        entityType: 'Role',
        entityId: role.id,
        entityName: role.name,
        metadata: { reason: 'Default role on org creation' },
        ipAddress: undefined,
        userAgent: 'SYSTEM',
        notify: false,
        mail: false,
      });
    }

    return result.org;
  }

  async syncDefaultRolesForOrg(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, name: true },
    });

    if (!org) throw new BadRequestException('Organization not found');

    const existingRoles = await this.prisma.role.findMany({
      where: { orgId },
      select: { id: true, name: true },
    });

    const existingNames = existingRoles.map((r) => r.name);
    const missingRoles = DEFAULT_ORG_ROLES.filter(
      (r) => !existingNames.includes(r.name),
    );

    // Add missing roles with permissions
    for (const roleDef of missingRoles) {
      const createdRole = await this.prisma.role.create({
        data: {
          orgId,
          name: roleDef.name,
          isSystem: roleDef.isSystem ?? false,
        },
      });

      await this.assignDefaultPermissionsToRole(createdRole.id, createdRole.name);

      this.logger.log(`🏷 Added role "${roleDef.name}" to "${org.name}"`);

      await this.auditLogs.log({
        orgId: org.id,
        userId: undefined,
        action: 'ROLE_AUTO_ADDED',
        entityType: 'Role',
        entityId: createdRole.id,
        entityName: createdRole.name,
        metadata: { reason: 'System sync on startup', isDefaultSystemRole: true },
        ipAddress: undefined,
        userAgent: 'SYSTEM_STARTUP',
        notify: false,
        mail: false,
      });
    }

    // Also sync permissions for existing roles that may be missing them
    // (handles orgs created before this fix was applied)
    for (const role of existingRoles) {
      await this.assignDefaultPermissionsToRole(role.id, role.name);
    }

    if (missingRoles.length === 0) {
      this.logger.log(`✔ "${org.name}" already has all default roles`);
    }

    return { added: missingRoles.length };
  }

  async getOrganizationWithRoles(orgId: string, userId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, orgId },
      include: {
        org: {
          include: {
            roles: { orderBy: { createdAt: 'asc' } },
            memberships: {
              include: {
                user: { select: { id: true, email: true } },
                role: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!membership) {
      throw new BadRequestException(
        'Organization not found or you are not a member',
      );
    }

    return membership.org;
  }

  async getUserOrganizations(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      include: {
        org: true,
        role: true,
      },
      orderBy: { isDefault: 'desc' }, // active org comes first
    });

    return memberships.map((m) => ({
      membershipId: m.id,
      org: {
        id: m.org.id,
        name: m.org.name,
        slug: m.org.slug,
        description: m.org.description,
        isSystem: m.org.isSystem,
      },
      role: {
        id: m.role.id,
        name: m.role.name,
      },
      isDefault: m.isDefault,
      status: m.status,
      joinedAt: m.joinedAt,
    }));
  }

  async switchActiveOrganization(userId: string, orgId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
    });

    if (!membership) {
      throw new NotFoundException('You are not a member of this organization');
    }

    await this.prisma.$transaction([
      this.prisma.membership.updateMany({
        where: { userId },
        data: { isDefault: false },
      }),
      this.prisma.membership.update({
        where: { id: membership.id },
        data: { isDefault: true },
      }),
    ]);

    const updated = await this.prisma.membership.findUnique({
      where: { id: membership.id },
      include: { org: true, role: true },
    });

    // This should never happen since we just updated it, but TypeScript doesn't know that
    if (!updated) {
      throw new NotFoundException('Membership not found after update');
    }

    return {
      message: `Switched to organization ${updated.org.name}`,
      org: {
        id: updated.org.id,
        name: updated.org.name,
        slug: updated.org.slug,
        isSystem: updated.org.isSystem,
      },
      role: { id: updated.role.id, name: updated.role.name },
      isDefault: updated.isDefault,
    };
  }

  async getDashboardStats(orgId: string) {
    const [totalExams, totalQuestions, activeMembers, avgScoreAgg] =
      await Promise.all([
        this.prisma.exam.count({ where: { orgId } }),
        this.prisma.question.count({ where: { orgId } }),
        this.prisma.membership.count({
          where: { orgId, status: 'ACTIVE' }, // removed role: 'STUDENT' — that role doesn't exist
        }),
        this.prisma.examResult.aggregate({
          where: { exam: { orgId } },
          _avg: { score: true },
        }),
      ]);

    return {
      totalExams,
      activeMembers,
      totalQuestions,
      averageScore: Math.round(avgScoreAgg._avg.score ?? 0),
    };
  }
}