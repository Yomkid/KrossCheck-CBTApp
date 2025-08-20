// src/organizations/organization.service.ts
import {
  Injectable,
  BadRequestException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MailService } from '../mail/mail.service';
import slugify from 'slugify';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { DEFAULT_ORG_ROLES } from '../config/organization';
import { Role, Organization } from '@prisma/client';

@Injectable()
export class OrganizationsService implements OnModuleInit {
  private readonly logger = new Logger(OrganizationsService.name);

  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
    private mail: MailService,
  ) {}

  async onModuleInit() {
    const orgs = await this.prisma.organization.findMany({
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
      select: { id: true, name: true },
    });

    if (!org) {
      throw new BadRequestException('Organization not found');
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
}
