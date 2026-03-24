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
  ) { }

  // ─────────────────────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────────────────────────────────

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
  // ─────────────────────────────────────────────────────────────────────────

  async create(dto: CreateMenuDto, user: { id: string; ip?: string; userAgent?: string }) {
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
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateMenuDto, user: { id: string; ip?: string; userAgent?: string }) {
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

    const activeMembership = memberships.find(m => m.orgId === userOrgId)
      ?? memberships[0];
    const userRoleId = activeMembership?.roleId ?? null;
    const activeOrg = activeMembership?.org ?? null;
    const activeRole = activeMembership?.role ?? null;
    const roleName = activeRole?.name ?? '';
    const rolePerms = activeMembership?.role?.rolePermissions
      .map(rp => rp.permission.name) ?? [];

    // 1. Global menus — always, for every authenticated user
    const globalMenus = await this.prisma.menu.findMany({
      where: { orgId: null, isVisible: true, parentId: null },
      include: this.menuInclude,
      orderBy: { order: 'asc' },
    });

    // 2. Org menus
    let orgMenus: any[] = [];
    if (userOrgId && activeOrg && !activeOrg.isSystem) {
      const isOwner = roleName === 'Owner';

      if (isOwner) {
        // Owner sees ALL menus that belong to their org — no RoleMenu gate
        orgMenus = await this.prisma.menu.findMany({
          where: { orgId: userOrgId, isVisible: true, parentId: null },
          include: this.menuInclude,
          orderBy: { order: 'asc' },
        });
      } else {
        // Other roles — only what org admin has assigned and activated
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

    // 3. System menus — system org members with MENU_SYSTEM_* permissions
    //    see ALL system menus directly, no RoleMenu gate needed
    let systemMenus: any[] = [];
    const sysMembership = memberships.find(m => m.org?.isSystem);
    if (sysMembership) {
      const hasSystemMenuPerm = rolePerms.some(p =>
        ['MENU_SYSTEM_CREATE', 'MENU_SYSTEM_UPDATE', 'MENU_SYSTEM_DELETE', 'MENU_READ']
          .includes(p)
      );
      if (hasSystemMenuPerm) {
        systemMenus = await this.prisma.menu.findMany({
          where: {
            orgId: sysMembership.orgId,
            isVisible: true,
            parentId: null,
          },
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
  // CATALOGUE
  // All menus an org admin can pick from when assigning to roles
  // ─────────────────────────────────────────────────────────────────────────

  async getMenuCatalogue(orgId: string) {
    // Only return menus that belong to this specific org.
    // Global menus (orgId=null) are automatic — no assignment needed.
    // System menus (isSystem=true org) are platform-only — not org admin's concern.
    return this.prisma.menu.findMany({
      where: {
        orgId,           // strictly this org only
        isVisible: true,
        parentId: null,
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
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, orgId },
    });
    if (!role) throw new NotFoundException('Role not found in this organisation');

    const ops = menuIds.map(menuId =>
      this.prisma.roleMenu.upsert({
        where: { orgId_roleId_menuId: { orgId, roleId, menuId } },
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
      data: { isActive },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ROLE-MENU: GET ASSIGNMENTS  ← was missing, caused controller crash
  // Returns all RoleMenu rows for a role in an org, with menu detail included
  // ─────────────────────────────────────────────────────────────────────────

  async getRoleMenuAssignments(roleId: string, orgId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, orgId },
    });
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
  // System admin grants/revokes an org's ability to create their own menus
  // ─────────────────────────────────────────────────────────────────────────

  async setOrgMenuPermission(
    orgId: string,
    canCreateMenu: boolean,
    grantedBy: string,
  ) {
    return this.prisma.orgMenuPermission.upsert({
      where: { orgId },
      create: { orgId, canCreateMenu, grantedBy, grantedAt: new Date() },
      update: { canCreateMenu, grantedBy, grantedAt: new Date() },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ORG MENU PERMISSION: GET  ← was missing, caused controller crash
  // Read-only check — used by frontend to know if org can create menus
  // ─────────────────────────────────────────────────────────────────────────

  async getOrgMenuPermission(orgId: string) {
    return this.prisma.orgMenuPermission.findUnique({
      where: { orgId },
    });
  }
}