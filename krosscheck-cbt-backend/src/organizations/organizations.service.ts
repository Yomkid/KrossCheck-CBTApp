// src/organizations/organization.service.ts
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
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
import { Role, Organization, OrgStatus } from '@prisma/client';
import { RegisterOrgWithPlanDto } from './dto/register-org-with-plan.dto';
import { SubscriptionsService } from 'src/billing/subscriptions/subscriptions.service';

@Injectable()
export class OrganizationsService implements OnModuleInit {
  async getRoles(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, name: true },
    });

    if (!org) {
      throw new BadRequestException('Organization not found');
    }

    const roles = await this.prisma.role.findMany({
      where: { orgId },
      orderBy: { createdAt: 'asc' },
    });

    return roles;
  }

  private readonly logger = new Logger(OrganizationsService.name);

  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
    private mail: MailService,
    private subscriptionsService: SubscriptionsService,
  ) { }

  async onModuleInit() {
    const orgs = await this.prisma.organization.findMany({
      where: { isSystem: false },
      select: { id: true, name: true },
    });
    for (const org of orgs) {
      await this.syncDefaultRolesForOrg(org.id);
    }
  }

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

  async createOrgByUser(
    userId: string,
    dto: CreateOrganizationDto,
    req?: any,
  ): Promise<Organization> {
    const slug = dto.slug ? dto.slug : await this.generateUniqueSlug(dto.name);

    const result = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description ?? '',
        },
      });

      const createdRoles: Role[] = [];
      for (const role of DEFAULT_ORG_ROLES) {
        const createdRole = await tx.role.create({
          data: {
            orgId: org.id,
            name: role.name,
            isSystem: role.isSystem ?? false,
          },
        });
        createdRoles.push(createdRole);
      }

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
      select: { id: true, name: true, isSystem: true },
    });

    if (!org) {
      throw new BadRequestException('Organization not found');
    }

    if (org.isSystem) {
      throw new ForbiddenException(
        'Default tenant roles cannot be synchronised for the System Platform organisation',
      );
    }

    const existingRoles = await this.prisma.role.findMany({
      where: { orgId },
      select: { name: true },
    });

    const existingNames = existingRoles.map((r) => r.name);
    const missingRoles = DEFAULT_ORG_ROLES.filter(
      (r) => !existingNames.includes(r.name),
    );

    if (missingRoles.length > 0) {
      for (const role of missingRoles) {
        const createdRole = await this.prisma.role.create({
          data: {
            orgId,
            name: role.name,
            isSystem: role.isSystem ?? false,
          },
        });

        this.logger.log(`🏷 Added role "${role.name}" to "${org.name}"`);

        await this.auditLogs.log({
          orgId: org.id,
          userId: undefined,
          action: 'ROLE_AUTO_ADDED',
          entityType: 'Role',
          entityId: createdRole.id,
          entityName: createdRole.name,
          metadata: {
            reason: 'System sync on startup',
            isDefaultSystemRole: true,
          },
          ipAddress: undefined,
          userAgent: 'SYSTEM_STARTUP',
          notify: false,
          mail: false,
        });
      }
    } else {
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
        org: {
          include: {
            roles: true, // optional
          },
        },
        role: true,
      },
      orderBy: { joinedAt: 'asc' },
    });

    return memberships.map((m) => ({
      membershipId: m.id,
      org: {
        id: m.org.id,
        name: m.org.name,
        slug: m.org.slug,
        description: m.org.description,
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

  async getSystemOrg() {
    return this.prisma.organization.findFirst({
      where: { isSystem: true },
      select: { id: true, name: true, slug: true, isSystem: true },
    });
  }

  async getAllOrganizations() {
    return this.prisma.organization.findMany({
      where: {
        isSystem: false,       // exclude the system org itself
        status: OrgStatus.ACTIVE,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async getDashboardStats(orgId: string) {
    const totalExams = await this.prisma.exam.count({
      where: { orgId },
    });

    const totalQuestions = await this.prisma.question.count({
      where: { orgId },
    });

    // Corrected: Filter memberships by role name through the relation
    const activeStudents = await this.prisma.membership.count({
      where: {
        orgId,
        status: 'ACTIVE',
        role: {
          name: 'STUDENT' // Filter by role name through the role relation
        }
      },
    });

    // Assuming results table stores scores
    const avgScoreAgg = await this.prisma.examResult.aggregate({
      where: { exam: { orgId } },
      _avg: { score: true },
    });

    return {
      totalExams,
      activeStudents,
      totalQuestions,
      averageScore: Math.round(avgScoreAgg._avg.score || 0),
    };
  }


  // new method:
  async registerOrganizationWithPlan(userId: string, dto: RegisterOrgWithPlanDto, req?: any) {
    const plan = await this.prisma.plan.findUnique({
      where: { id: dto.planId },
      include: { subscriptionProduct: true },
    });
    if (!plan) throw new BadRequestException('Plan not found');
    if (plan.subscriptionProduct?.key !== 'PLATFORM_ORG') {
      throw new BadRequestException('This plan is not an organization plan');
    }

    const org = await this.createOrgByUser(userId, dto, req);

    const subscriptionResult = await this.subscriptionsService.subscribeToProductPlan({
      orgId: org.id,
      planId: dto.planId,
    });

    return { org, ...subscriptionResult };
  }

}