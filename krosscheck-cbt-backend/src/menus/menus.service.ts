import { SYSTEM_ADMIN_PERMISSION } from '../config/system-permissions.config';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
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

  private async getUserPermissions(userId: string): Promise<string[]> {
    const memberships = await this.prisma.membership.findMany({
      where: { userId, status: 'ACTIVE' },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
      },
    });
    return memberships.flatMap(m =>
      m.role.rolePermissions.map(rp => rp.permission.name),
    );
  }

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

  private resolveVisibility(
    menuIsVisible: boolean,
    overrides: { orgId: string | null; isVisible: boolean }[],
    userOrgId: string | null,
    isSystemAdmin: boolean,
  ): boolean {
    if (isSystemAdmin) return true;

    const orgOverride = overrides.find(o => o.orgId === userOrgId);
    if (orgOverride !== undefined) return orgOverride.isVisible;

    const platformOverride = overrides.find(o => o.orgId === null);
    if (platformOverride !== undefined) return platformOverride.isVisible;

    return menuIsVisible;
  }

  private applyOverrides(
    menus: any[],
    allOverrides: Map<string, { orgId: string | null; isVisible: boolean }[]>,
    userOrgId: string | null,
    isSystemAdmin: boolean,
  ): any[] {
    return menus.filter(menu => {
      const overrides = allOverrides.get(menu.id) ?? [];
      return this.resolveVisibility(menu.isVisible, overrides, userOrgId, isSystemAdmin);
    });
  }

  private async loadOverrides(
    menuIds: string[],
  ): Promise<Map<string, { orgId: string | null; isVisible: boolean }[]>> {
    if (menuIds.length === 0) return new Map();

    const overrides = await this.prisma.menuOverride.findMany({
      where: { menuId: { in: menuIds } },
      select: { menuId: true, orgId: true, isVisible: true },
    });

    const map = new Map<string, { orgId: string | null; isVisible: boolean }[]>();
    for (const o of overrides) {
      if (!map.has(o.menuId)) map.set(o.menuId, []);
      map.get(o.menuId)!.push({ orgId: o.orgId, isVisible: o.isVisible });
    }
    return map;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────

  async create(
    dto: CreateMenuDto,
    user: { id: string; ip?: string; userAgent?: string },
  ) {
    if (dto.isDefault && dto.orgId) {
      throw new BadRequestException(
        'isDefault menus must not have an orgId — they apply to all organisations',
      );
    }

    if (dto.orgId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.orgId },
        select: { id: true },
      });
      if (!org) throw new NotFoundException(`Organization ${dto.orgId} not found`);
    }

    const menu = await this.prisma.menu.create({
      data: {
        title:        dto.title,
        path:         dto.path         ?? null,
        icon:         dto.icon         ?? null,
        orgId:        dto.orgId        ?? null,
        permissionId: dto.permissionId ?? null,
        parentId:     dto.parentId     ?? null,
        order:        dto.order        ?? 0,
        isVisible:    dto.isVisible    ?? true,
        isDefault:    dto.isDefault    ?? false,
      },
    });

    if (dto.children?.length) {
      await this.createChildren(menu.id, dto.children, dto.orgId ?? null);
    }

    const scope = dto.isDefault
      ? 'org-default (all orgs)'
      : dto.orgId ? 'org-specific' : 'global';

    await this.auditLogs.log({
      orgId:      menu.orgId ?? undefined,
      userId:     user.id,
      action:     'MENU_CREATED',
      entityType: 'Menu',
      entityId:   menu.id,
      entityName: menu.title,
      metadata:   { orgId: dto.orgId ?? null, scope },
      ipAddress:  user.ip,
      userAgent:  user.userAgent,
      notify:     false,
      mail:       false,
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
          title:        child.title,
          path:         child.path         ?? null,
          icon:         child.icon         ?? null,
          orgId:        child.orgId        ?? orgId,
          permissionId: child.permissionId ?? null,
          parentId,
          order:        child.order        ?? 0,
          isVisible:    child.isVisible    ?? true,
          isDefault:    false,
        },
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────────────────────

  async update(
    id: string,
    dto: UpdateMenuDto,
    user: { id: string; ip?: string; userAgent?: string },
  ) {
    const existing = await this.prisma.menu.findUnique({
      where: { id },
      include: { org: { select: { isSystem: true } } },
    });
    if (!existing) throw new NotFoundException('Menu not found');

    const isSystemOrGlobal = !existing.orgId || existing.org?.isSystem;
    if (isSystemOrGlobal) {
      const permissions = await this.getUserPermissions(user.id);
      if (!permissions.includes('MENU_SYSTEM_UPDATE')) {
        throw new ForbiddenException(
          'You need MENU_SYSTEM_UPDATE permission to edit global or system menus',
        );
      }
    }

    const menu = await this.prisma.menu.update({ where: { id }, data: dto });

    await this.auditLogs.log({
      orgId:      menu.orgId ?? undefined,
      userId:     user.id,
      action:     'MENU_UPDATED',
      entityType: 'Menu',
      entityId:   menu.id,
      entityName: menu.title,
      metadata:   dto,
      ipAddress:  user.ip,
      userAgent:  user.userAgent,
      notify:     false,
      mail:       false,
    });

    return menu;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE
  // ─────────────────────────────────────────────────────────────────────────

  async remove(
    id: string,
    user: { id: string; ip?: string; userAgent?: string },
  ) {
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
      orgId:      menu.orgId ?? undefined,
      userId:     user.id,
      action:     'MENU_DELETED',
      entityType: 'Menu',
      entityId:   menu.id,
      entityName: menu.title,
      metadata:   {},
      ipAddress:  user.ip,
      userAgent:  user.userAgent,
      notify:     false,
      mail:       false,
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
  // GET ALL MENUS — system admin toggle/manage tab
  // No isVisible filter — platform admins see everything.
  // Uses menuOverrides (the actual relation name in schema).
  // ─────────────────────────────────────────────────────────────────────────

  async getAllMenus() {
    return this.prisma.menu.findMany({
      where: { parentId: null },
      include: {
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
        // menuOverrides is the relation name defined in schema.prisma on Menu model
        menuOverrides: {
          include: {
            org: { select: { id: true, name: true, slug: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: [{ orgId: 'asc' }, { order: 'asc' }],
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MENU OVERRIDES
  // ─────────────────────────────────────────────────────────────────────────

  async getMenuOverrides(menuId: string) {
    const menu = await this.prisma.menu.findUnique({ where: { id: menuId } });
    if (!menu) throw new NotFoundException('Menu not found');

    return this.prisma.menuOverride.findMany({
      where: { menuId },
      include: { org: { select: { id: true, name: true, slug: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Set a visibility override for a menu.
   *
   * IMPORTANT: Cannot use upsert with null in a composite unique constraint.
   * Uses findFirst by menuId + orgId, then create or update by id.
   *
   * scope = 'platform' → orgId = null  → hides/shows for ALL users
   *                       (platform admins are always immune)
   * scope = 'org'      → orgId = given → hides/shows for that org's members only
   */
  async setMenuOverride(
    menuId: string,
    dto: {
      scope: 'platform' | 'org';
      orgId?: string;
      isVisible: boolean;
      reason?: string;
    },
    createdBy: string,
  ) {
    // Step 1: Verify menu exists
    const menu = await this.prisma.menu.findUnique({ where: { id: menuId } });
    if (!menu) throw new NotFoundException('Menu not found');

    // Step 2: Validate org scope
    if (dto.scope === 'org' && !dto.orgId) {
      throw new BadRequestException('orgId is required for org-scope overrides');
    }

    if (dto.scope === 'org' && dto.orgId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.orgId },
        select: { id: true, isSystem: true },
      });
      if (!org) throw new NotFoundException(`Organization ${dto.orgId} not found`);
      if (org.isSystem) {
        throw new BadRequestException(
          'Cannot set org overrides for the system organisation — platform admins always see all menus',
        );
      }
    }

    // Step 3: Resolve orgId — null for platform-wide, string for org-specific
    const orgIdValue: string | null =
      dto.scope === 'platform' ? null : (dto.orgId ?? null);

    // Step 4: Find existing override using findFirst (NOT findUnique)
    // findUnique with composite unique fails when orgId is null — Prisma limitation.
    const existing = await this.prisma.menuOverride.findFirst({
      where: {
        menuId,
        orgId: orgIdValue,  // Prisma handles null equality correctly in findFirst
      },
    });

    // Step 5: Create or update using the record's own id
    let override: any;

    if (existing) {
      override = await this.prisma.menuOverride.update({
        where: { id: existing.id },
        data: {
          isVisible: dto.isVisible,
          reason:    dto.reason?.trim() || null,
          createdBy,
        },
        include: { org: { select: { id: true, name: true } } },
      });
    } else {
      override = await this.prisma.menuOverride.create({
        data: {
          menuId,
          orgId:     orgIdValue,
          isVisible: dto.isVisible,
          reason:    dto.reason?.trim() || null,
          createdBy,
        },
        include: { org: { select: { id: true, name: true } } },
      });
    }

    await this.auditLogs.log({
      userId:     createdBy,
      action:     dto.isVisible ? 'MENU_OVERRIDE_ENABLED' : 'MENU_OVERRIDE_DISABLED',
      entityType: 'MenuOverride',
      entityId:   override.id,
      entityName: menu.title,
      metadata:   {
        scope:     dto.scope,
        orgId:     orgIdValue,
        isVisible: dto.isVisible,
        reason:    dto.reason,
      },
      notify: false,
      mail:   false,
    });

    return override;
  }

  /**
   * Remove a visibility override — restores the menu to its base isVisible state.
   * Uses findFirst then delete by id (same null-safe pattern as setMenuOverride).
   */
  async removeMenuOverride(
    menuId: string,
    scope: 'platform' | 'org',
    orgId?: string,
  ) {
    const resolvedOrgId: string | null =
      scope === 'platform' ? null : (orgId ?? null);

    const existing = await this.prisma.menuOverride.findFirst({
      where: { menuId, orgId: resolvedOrgId },
    });

    if (!existing) {
      throw new NotFoundException(
        `No override found for menu ${menuId} with scope "${scope}"${orgId ? ` and org ${orgId}` : ''}`,
      );
    }

    return this.prisma.menuOverride.delete({ where: { id: existing.id } });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET MENUS FOR USER  ← main sidebar query
  // ─────────────────────────────────────────────────────────────────────────

  async getMenusForUser(user: any) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId: user.id, status: 'ACTIVE' },
      include: {
        org: { select: { id: true, isSystem: true } },
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
      },
    });

    let userOrgId: string | null = user.activeOrgId ?? user.orgId ?? null;
    if (!userOrgId && memberships.length > 0) {
      const def = memberships.find(m => m.isDefault) ?? memberships[0];
      userOrgId = def?.orgId ?? null;
    }

    const activeMembership =
      memberships.find(m => m.orgId === userOrgId) ?? memberships[0];

    const userRoleId = activeMembership?.roleId ?? null;
    const activeOrg  = activeMembership?.org    ?? null;
    const roleName   = activeMembership?.role?.name ?? '';
    const rolePerms  = activeMembership?.role?.rolePermissions
      .map(rp => rp.permission.name) ?? [];

    const isSystemAdmin =
      activeOrg?.isSystem === true &&
      activeMembership?.role?.orgId === activeOrg.id &&
      activeMembership.role.rolePermissions.some(
        rp =>
          rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
          rp.permission.orgId === null,
      );

    // ── 1. Global menus ───────────────────────────────────────────────────
    const rawGlobalMenus = await this.prisma.menu.findMany({
      where: { orgId: null, isDefault: false, isVisible: true, parentId: null },
      include: this.menuInclude,
      orderBy: { order: 'asc' },
    });

    const globalOverrides = await this.loadOverrides(rawGlobalMenus.map(m => m.id));
    const globalMenus = isSystemAdmin
      ? rawGlobalMenus
      : this.applyOverrides(rawGlobalMenus, globalOverrides, userOrgId, false);

    // ── 2. Org menus ──────────────────────────────────────────────────────
    let orgMenus: any[] = [];

    if (userOrgId && activeOrg && !activeOrg.isSystem) {
      const isOwner = roleName === 'Owner';

      if (isOwner) {
        const rawOrgMenus = await this.prisma.menu.findMany({
          where: {
            isVisible: true,
            parentId:  null,
            OR: [
              { orgId: userOrgId, isDefault: false },
              { orgId: null,      isDefault: true  },
            ],
          },
          include: this.menuInclude,
          orderBy: { order: 'asc' },
        });

        const orgMenuOverrides = await this.loadOverrides(rawOrgMenus.map(m => m.id));
        orgMenus = this.applyOverrides(rawOrgMenus, orgMenuOverrides, userOrgId, false);
      } else {
        const roleMenus = await this.prisma.roleMenu.findMany({
          where: { orgId: userOrgId, roleId: userRoleId, isActive: true },
          select: { menuId: true },
        });
        const ids = roleMenus.map(r => r.menuId);

        if (ids.length > 0) {
          const rawAssigned = await this.prisma.menu.findMany({
            where: { id: { in: ids }, isVisible: true, parentId: null },
            include: this.menuInclude,
            orderBy: { order: 'asc' },
          });

          const assignedOverrides = await this.loadOverrides(rawAssigned.map(m => m.id));
          orgMenus = this.applyOverrides(rawAssigned, assignedOverrides, userOrgId, false);
        }
      }
    }

    // ── 3. System menus — only when active org IS the system org ──────────
    // Platform admins bypass all isVisible filters and overrides.
    let systemMenus: any[] = [];

    if (isSystemAdmin) {
      const hasMenuPerm = rolePerms.some(p =>
        ['MENU_SYSTEM_CREATE', 'MENU_SYSTEM_UPDATE', 'MENU_SYSTEM_DELETE', 'MENU_READ']
          .includes(p),
      );
      if (hasMenuPerm) {
        systemMenus = await this.prisma.menu.findMany({
          where: { orgId: userOrgId, parentId: null },
          include: this.menuInclude,
          orderBy: { order: 'asc' },
        });
      }
    }

    return {
      globalMenus,
      orgMenus,
      systemMenus,
      allMenus: [...globalMenus, ...orgMenus, ...systemMenus],
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CATALOGUE — org admin role-assignment panel
  // ─────────────────────────────────────────────────────────────────────────

  async getMenuCatalogue(orgId: string) {
    return this.prisma.menu.findMany({
      where: {
        isVisible: true,
        parentId:  null,
        OR: [
          { orgId,       isDefault: false },
          { orgId: null, isDefault: true  },
        ],
      },
      include: this.menuInclude,
      orderBy: { order: 'asc' },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ROLE-MENU ASSIGNMENT
  // ─────────────────────────────────────────────────────────────────────────

  async assignMenusToRole(
    orgId: string,
    roleId: string,
    menuIds: string[],
    assignedBy: string,
  ) {
    const role = await this.prisma.role.findFirst({ where: { id: roleId, orgId } });
    if (!role) throw new NotFoundException('Role not found in this organisation');

    const ops = menuIds.map(menuId =>
      this.prisma.roleMenu.upsert({
        where:  { orgId_roleId_menuId: { orgId, roleId, menuId } },
        create: { orgId, roleId, menuId, isActive: true, assignedBy },
        update: { isActive: true, assignedBy },
      }),
    );

    return this.prisma.$transaction(ops);
  }

  async toggleRoleMenu(
    orgId: string,
    roleId: string,
    menuId: string,
    isActive: boolean,
  ) {
    const existing = await this.prisma.roleMenu.findUnique({
      where: { orgId_roleId_menuId: { orgId, roleId, menuId } },
    });
    if (!existing) throw new NotFoundException('Menu not assigned to this role');

    return this.prisma.roleMenu.update({
      where: { orgId_roleId_menuId: { orgId, roleId, menuId } },
      data:  { isActive },
    });
  }

  async getRoleMenuAssignments(roleId: string, orgId: string) {
    const role = await this.prisma.role.findFirst({ where: { id: roleId, orgId } });
    if (!role) throw new NotFoundException('Role not found in this organisation');

    return this.prisma.roleMenu.findMany({
      where: { roleId, orgId },
      include: {
        menu: {
          include: {
            permission: true,
            org: { select: { id: true, name: true, isSystem: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ORG MENU PERMISSION
  // ─────────────────────────────────────────────────────────────────────────

  async setOrgMenuPermission(
    orgId: string,
    canCreateMenu: boolean,
    grantedBy: string,
  ) {
    return this.prisma.orgMenuPermission.upsert({
      where:  { orgId },
      create: { orgId, canCreateMenu, grantedBy, grantedAt: new Date() },
      update: { canCreateMenu, grantedBy, grantedAt: new Date() },
    });
  }

  async getOrgMenuPermission(orgId: string) {
    return this.prisma.orgMenuPermission.findUnique({ where: { orgId } });
  }
}