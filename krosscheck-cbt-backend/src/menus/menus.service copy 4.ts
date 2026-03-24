import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class MenusService {
  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  /** All permission names across every active membership for this user */
  private async getUserPermissions(userId: string): Promise<string[]> {
    const memberships = await this.prisma.membership.findMany({
      where: { userId, status: 'ACTIVE' },
      include: {
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
      },
    });
    return memberships.flatMap(m =>
      m.role.rolePermissions.map(rp => rp.permission.name),
    );
  }

  /** Shared Prisma include used across all menu queries */
  private get menuInclude(): Prisma.MenuInclude {
    return {
      children: {
        where: { isVisible: true },
        include: {
          permission: true,
          org: { select: { id: true, isSystem: true } },
          children: {
            where: { isVisible: true },
            include: { permission: true },
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      },
      permission: true,
      org: { select: { id: true, name: true, isSystem: true } },
    };
  }

  /**
   * Filter a list of menus (and their children) down to only what
   * the user's permission names allow.
   */
  private applyPermissionFilter(menus: any[], allowed: string[]): any[] {
    return menus
      .filter(m => !m.permission || allowed.includes(m.permission.name))
      .map(m => ({
        ...m,
        children: (m.children ?? [])
          .filter((c: any) => !c.permission || allowed.includes(c.permission.name))
          .map((c: any) => ({
            ...c,
            children: (c.children ?? []).filter(
              (gc: any) => !gc.permission || allowed.includes(gc.permission.name),
            ),
          })),
      }));
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // The controller already checked MENU_SYSTEM_CREATE via PermissionsGuard.
  // The service only validates that the orgId in the DTO is real.
  // ─────────────────────────────────────────────────────────────────────────

  async create(dto: CreateMenuDto, user: { id: string; ip?: string; userAgent?: string }) {
    // Validate orgId if provided
    if (dto.orgId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.orgId },
        select: { id: true },
      });
      if (!org) throw new NotFoundException(`Organization ${dto.orgId} not found`);
    }

    const menu = await this.prisma.menu.create({
      data: {
        title: dto.title,
        path: dto.path ?? null,
        icon: dto.icon ?? null,
        orgId: dto.orgId ?? null,
        permissionId: dto.permissionId ?? null,
        parentId: dto.parentId ?? null,
        order: dto.order ?? 0,
        isVisible: dto.isVisible ?? true,
      },
    });

    if (dto.children?.length) {
      await this.createChildren(menu.id, dto.children, dto.orgId ?? null);
    }

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,
      userId: user.id,
      action: 'MENU_CREATED',
      entityType: 'Menu',
      entityId: menu.id,
      entityName: menu.title,
      metadata: { orgId: dto.orgId ?? null, scope: dto.orgId ? 'org/system' : 'global' },
      ipAddress: user.ip,
      userAgent: user.userAgent,
      notify: false,
      mail: false,
    });

    return this.prisma.menu.findUnique({
      where: { id: menu.id },
      include: this.menuInclude,
    });
  }

  private async createChildren(
    parentId: string,
    children: any[],
    orgId: string | null,
  ) {
    for (const child of children) {
      await this.prisma.menu.create({
        data: {
          title: child.title,
          path: child.path ?? null,
          icon: child.icon ?? null,
          orgId: child.orgId ?? orgId,
          permissionId: child.permissionId ?? null,
          parentId,
          order: child.order ?? 0,
          isVisible: child.isVisible ?? true,
        },
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE
  // Controller checked MENU_ORG_UPDATE (minimum bar).
  // Service escalates: if this menu is global/system, user also needs MENU_SYSTEM_UPDATE.
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateMenuDto, user: { id: string; ip?: string; userAgent?: string }) {
    const existing = await this.prisma.menu.findUnique({
      where: { id },
      include: { org: { select: { isSystem: true } } },
    });
    if (!existing) throw new NotFoundException('Menu not found');

    const isSystemOrGlobal = !existing.orgId || existing.org?.isSystem;

    if (isSystemOrGlobal) {
      // Needs elevated permission — check it here since controller only checked ORG level
      const permissions = await this.getUserPermissions(user.id);
      if (!permissions.includes('MENU_SYSTEM_UPDATE')) {
        throw new ForbiddenException(
          'You need MENU_SYSTEM_UPDATE permission to edit global or system menus',
        );
      }
    }

    const menu = await this.prisma.menu.update({ where: { id }, data: dto });

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,
      userId: user.id,
      action: 'MENU_UPDATED',
      entityType: 'Menu',
      entityId: menu.id,
      entityName: menu.title,
      metadata: dto,
      ipAddress: user.ip,
      userAgent: user.userAgent,
      notify: false,
      mail: false,
    });

    return menu;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE
  // Same escalation pattern as update.
  // ─────────────────────────────────────────────────────────────────────────

  async remove(id: string, user: { id: string; ip?: string; userAgent?: string }) {
    const existing = await this.prisma.menu.findUnique({
      where: { id },
      include: { org: { select: { isSystem: true } } },
    });
    if (!existing) throw new NotFoundException('Menu not found');

    const isSystemOrGlobal = !existing.orgId || existing.org?.isSystem;

    if (isSystemOrGlobal) {
      const permissions = await this.getUserPermissions(user.id);
      if (!permissions.includes('MENU_SYSTEM_DELETE')) {
        throw new ForbiddenException(
          'You need MENU_SYSTEM_DELETE permission to delete global or system menus',
        );
      }
    }

    const menu = await this.prisma.menu.delete({ where: { id } });

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,
      userId: user.id,
      action: 'MENU_DELETED',
      entityType: 'Menu',
      entityId: menu.id,
      entityName: menu.title,
      metadata: {},
      ipAddress: user.ip,
      userAgent: user.userAgent,
      notify: false,
      mail: false,
    });

    return menu;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FIND ONE
  // ─────────────────────────────────────────────────────────────────────────

  async findOne(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: this.menuInclude,
    });
    if (!menu) throw new NotFoundException('Menu not found');
    return menu;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET MENUS FOR USER  ← the main sidebar query
  //
  // Rules:
  //   1. GLOBAL menus (orgId = null)      → always returned, every user
  //   2. ORG menus (orgId = regular org)  → only the user's active org,
  //      AND only menus whose permission the user's role has
  //   3. SYSTEM menus (orgId = system org) → only users with MENU_SYSTEM_*
  //
  //   Orgs cannot see each other's menus.
  //   The system org's menus never appear in the org bucket.
  // ─────────────────────────────────────────────────────────────────────────

  async getMenusForUser(user: any) {
    // 1. Load memberships with full permission chain
    const userMemberships = await this.prisma.membership.findMany({
      where: { userId: user.id, status: 'ACTIVE' },
      include: {
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
        org: { select: { id: true, isSystem: true } },
      },
    });

    const allowedPermissions = userMemberships.flatMap(m =>
      m.role.rolePermissions.map(rp => rp.permission.name),
    );

    const hasSystemMenuAccess = allowedPermissions.some(p =>
      ['MENU_SYSTEM_CREATE', 'MENU_SYSTEM_UPDATE', 'MENU_SYSTEM_DELETE'].includes(p),
    );

    // 2. Resolve active org — with full fallback chain
    //    JWT activeOrgId → JWT orgId → default membership → first membership
    let userOrgId: string | null = user.activeOrgId ?? user.orgId ?? null;
    if (!userOrgId && userMemberships.length > 0) {
      const def = userMemberships.find((m: any) => m.isDefault) ?? userMemberships[0];
      userOrgId = def?.orgId ?? null;
    }

    // 3. GLOBAL menus — always, every user
    const rawGlobal = await this.prisma.menu.findMany({
      where: { orgId: null, isVisible: true, parentId: null },
      include: this.menuInclude,
      orderBy: { order: 'asc' },
    });

    // 4. ORG menus — user's active org only, never the system org
    let rawOrg: any[] = [];
    if (userOrgId) {
      const activeOrg = await this.prisma.organization.findUnique({
        where: { id: userOrgId },
        select: { isSystem: true },
      });
      if (activeOrg && !activeOrg.isSystem) {
        rawOrg = await this.prisma.menu.findMany({
          where: { orgId: userOrgId, isVisible: true, parentId: null },
          include: this.menuInclude,
          orderBy: { order: 'asc' },
        });
      }
    }

    // 5. SYSTEM menus — only for users with MENU_SYSTEM_* permissions
    let rawSystem: any[] = [];
    if (hasSystemMenuAccess) {
      const sysOrgs = await this.prisma.organization.findMany({
        where: { isSystem: true },
        select: { id: true },
      });
      const sysOrgIds = sysOrgs.map(o => o.id);
      if (sysOrgIds.length > 0) {
        rawSystem = await this.prisma.menu.findMany({
          where: { orgId: { in: sysOrgIds }, isVisible: true, parentId: null },
          include: this.menuInclude,
          orderBy: { order: 'asc' },
        });
      }
    }

    // 6. Apply permission filter to each bucket
    const globalMenus = this.applyPermissionFilter(rawGlobal, allowedPermissions);
    const orgMenus    = this.applyPermissionFilter(rawOrg,    allowedPermissions);
    const systemMenus = this.applyPermissionFilter(rawSystem,  allowedPermissions);

    return {
      globalMenus,
      orgMenus,
      systemMenus,
      allMenus: [...globalMenus, ...orgMenus, ...systemMenus],
    };
  }
}