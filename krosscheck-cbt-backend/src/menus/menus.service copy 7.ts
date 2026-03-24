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
  // TOGGLE VISIBILITY (system admin enable/disable any menu globally)
  // ─────────────────────────────────────────────────────────────────────────

  async toggleVisibility(id: string, userId: string) {
    const existing = await this.prisma.menu.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Menu not found');

    const permissions = await this.getUserPermissions(userId);
    if (!permissions.includes('MENU_SYSTEM_UPDATE')) {
      throw new ForbiddenException('You need MENU_SYSTEM_UPDATE permission');
    }

    return this.prisma.menu.update({
      where: { id },
      data: { isVisible: !existing.isVisible },
    });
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
  // GET ALL MENUS (system admin — enable/disable tab)
  // Returns every menu across all scopes for the management table
  // ─────────────────────────────────────────────────────────────────────────

  async getAllMenus() {
    return this.prisma.menu.findMany({
      where: { parentId: null },
      include: {
        ...this.menuInclude,
        org: { select: { id: true, name: true, isSystem: true } },
      },
      orderBy: [{ orgId: 'asc' }, { order: 'asc' }],
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET MENUS FOR USER  ← main sidebar query
  //
  // RULES:
  //   globalMenus  → orgId=null, isDefault=false  — every logged-in user
  //   orgMenus     → Owner: orgId=thisOrg OR (orgId=null AND isDefault=true)
  //                  Other roles: only RoleMenu-assigned + active
  //   systemMenus  → ONLY users whose active org is the system org
  //                  AND have MENU_READ or MENU_SYSTEM_* permission
  //
  // KEY FIX: systemMenus are NEVER returned to users in a regular org.
  // The check is: activeMembership.org.isSystem must be TRUE.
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

    // Resolve active org from JWT or memberships
    let userOrgId: string | null = user.activeOrgId ?? user.orgId ?? null;
    if (!userOrgId && memberships.length > 0) {
      const def = memberships.find(m => m.isDefault) ?? memberships[0];
      userOrgId = def?.orgId ?? null;
    }

    const activeMembership =
      memberships.find(m => m.orgId === userOrgId) ?? memberships[0];

    const userRoleId   = activeMembership?.roleId ?? null;
    const activeOrg    = activeMembership?.org    ?? null;
    const activeRole   = activeMembership?.role   ?? null;
    const roleName     = activeRole?.name         ?? '';
    const rolePerms    = activeMembership?.role?.rolePermissions
      .map(rp => rp.permission.name) ?? [];

    // ── 1. Global menus — orgId=null, isDefault=false ─────────────────────
    const globalMenus = await this.prisma.menu.findMany({
      where: { orgId: null, isDefault: false, isVisible: true, parentId: null },
      include: this.menuInclude,
      orderBy: { order: 'asc' },
    });

    // ── 2. Org menus ──────────────────────────────────────────────────────
    // Only for users whose active org is NOT the system org.
    // System org users have no "org menus" — they have system menus instead.
    let orgMenus: any[] = [];

    if (userOrgId && activeOrg && !activeOrg.isSystem) {
      const isOwner = roleName === 'Owner';

      if (isOwner) {
        // Owner sees all menus for their org + all isDefault menus
        orgMenus = await this.prisma.menu.findMany({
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
      } else {
        // Other roles — only RoleMenu-assigned and active
        const roleMenus = await this.prisma.roleMenu.findMany({
          where: { orgId: userOrgId, roleId: userRoleId, isActive: true },
          select: { menuId: true },
        });
        const ids = roleMenus.map(r => r.menuId);
        if (ids.length > 0) {
          orgMenus = await this.prisma.menu.findMany({
            where: { id: { in: ids }, isVisible: true, parentId: null },
            include: this.menuInclude,
            orderBy: { order: 'asc' },
          });
        }
      }
    }

    // ── 3. System menus ───────────────────────────────────────────────────
    // ONLY when the user's ACTIVE org is the system org.
    // Regular org users NEVER get system menus — even if they happen to
    // also have a system org membership.
    let systemMenus: any[] = [];

    if (activeOrg?.isSystem) {
      const hasMenuPerm = rolePerms.some(p =>
        ['MENU_SYSTEM_CREATE', 'MENU_SYSTEM_UPDATE', 'MENU_SYSTEM_DELETE', 'MENU_READ']
          .includes(p),
      );
      if (hasMenuPerm) {
        systemMenus = await this.prisma.menu.findMany({
          where: { orgId: userOrgId, isVisible: true, parentId: null },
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
  // CATALOGUE — what org admin sees when assigning menus to roles
  // Includes: org-specific menus + isDefault menus (apply to all orgs)
  // Excludes: global menus (automatic), system menus (not org admin's concern)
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