import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';

@Injectable()
export class MenusService {
  constructor(
    private prisma: PrismaService,
    private auditLogs: AuditLogsService,
  ) {}

  async create(dto: CreateMenuDto, user: any) {
    const menu = await this.prisma.menu.create({
      data: {
        title: dto.title,
        path: dto.path,
        icon: dto.icon,
        orgId: dto.orgId,
        permissionId: dto.permissionId,
        parentId: dto.parentId,
        order: dto.order ?? 0,
        isVisible: dto.isVisible ?? true,
      },
    });

    if (dto.children && dto.children.length > 0) {
      await this.createChildren(menu.id, dto.children, user);
    }

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,
      userId: user?.id,
      action: 'MENU_CREATED',
      entityType: 'Menu',
      entityId: menu.id,
      entityName: menu.title,
      metadata: dto,
      ipAddress: user?.ip,
      userAgent: user?.userAgent,
      notify: false,
      mail: false,
    });

    return this.prisma.menu.findUnique({
      where: { id: menu.id },
      include: { children: true },
    });
  }

  private async createChildren(parentId: string, children: any[], user: any) {
    for (const child of children) {
      await this.prisma.menu.create({
        data: {
          title: child.title,
          path: child.path,
          icon: child.icon,
          orgId: child.orgId,
          permissionId: child.permissionId,
          parentId: parentId,
          order: child.order ?? 0,
          isVisible: child.isVisible ?? true,
        },
      });
    }
  }

  async getMenusForUser(user: any) {
    // 1. Fetch user memberships with org + role + permissions
    const userMemberships = await this.prisma.membership.findMany({
      where: { userId: user.id, status: 'ACTIVE' },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
        org: {
          select: { id: true, isSystem: true },
        },
      },
    });

    // 2. Collect all permission names across every membership
    const allowedPermissions = userMemberships.flatMap(m =>
      m.role.rolePermissions.map(rp => rp.permission.name)
    );

    // 3. Check if user has system menu access
    const hasSystemMenuAccess = allowedPermissions.some(p =>
      ['MENU_SYSTEM_CREATE', 'MENU_SYSTEM_UPDATE', 'MENU_SYSTEM_DELETE'].includes(p)
    );

    // 4. User's active org id (may be undefined for users with no org)
    const userOrgId = user.activeOrgId ?? user.orgId ?? null;

    // ─────────────────────────────────────────────────────────────────
    // 5. ALWAYS fetch global menus — these are for everyone regardless
    //    of org membership. Never skip this.
    // ─────────────────────────────────────────────────────────────────
    const globalMenus = await this.prisma.menu.findMany({
      where: {
        orgId: null,
        isVisible: true,
        parentId: null, // top-level only — children come via include
      },
      include: {
        children: {
          where: { isVisible: true },
          include: {
            permission: true,
            children: {
              where: { isVisible: true },
              include: { permission: true },
            },
          },
          orderBy: { order: 'asc' },
        },
        permission: true,
        org: { select: { id: true, isSystem: true } },
      },
      orderBy: { order: 'asc' },
    });

    // 6. Fetch system menus — only if user has MENU_SYSTEM_* permissions
    let systemMenus: any[] = [];
    if (hasSystemMenuAccess) {
      systemMenus = await this.prisma.menu.findMany({
        where: {
          isVisible: true,
          parentId: null,
          org: { isSystem: true },
        },
        include: {
          children: {
            where: { isVisible: true },
            include: {
              permission: true,
              children: {
                where: { isVisible: true },
                include: { permission: true },
              },
            },
            orderBy: { order: 'asc' },
          },
          permission: true,
          org: { select: { id: true, isSystem: true } },
        },
        orderBy: { order: 'asc' },
      });
    }

    // 7. Fetch org-specific menus — only if user has an active org
    let orgMenus: any[] = [];
    if (userOrgId) {
      orgMenus = await this.prisma.menu.findMany({
        where: {
          orgId: userOrgId,
          isVisible: true,
          parentId: null,
          org: { isSystem: false }, // exclude system org menus from this bucket
        },
        include: {
          children: {
            where: { isVisible: true },
            include: {
              permission: true,
              children: {
                where: { isVisible: true },
                include: { permission: true },
              },
            },
            orderBy: { order: 'asc' },
          },
          permission: true,
          org: { select: { id: true, isSystem: true } },
        },
        orderBy: { order: 'asc' },
      });
    }

    // 8. Filter each group by the user's permissions
    const filterByPermission = (menus: any[]) =>
      menus
        .filter(menu => !menu.permission || allowedPermissions.includes(menu.permission.name))
        .map(menu => ({
          ...menu,
          children: (menu.children ?? [])
            .filter((child: any) => !child.permission || allowedPermissions.includes(child.permission.name))
            .map((child: any) => ({
              ...child,
              children: (child.children ?? []).filter(
                (gc: any) => !gc.permission || allowedPermissions.includes(gc.permission.name)
              ),
            })),
        }));

    const filteredGlobal = filterByPermission(globalMenus);
    const filteredOrg    = filterByPermission(orgMenus);
    const filteredSystem = filterByPermission(systemMenus);

    return {
      globalMenus: filteredGlobal,
      orgMenus:    filteredOrg,
      systemMenus: filteredSystem,
      allMenus:    [...filteredGlobal, ...filteredOrg, ...filteredSystem],
    };
  }

  async findOne(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: { children: true, permission: true },
    });
    if (!menu) throw new NotFoundException('Menu not found');
    return menu;
  }

  async update(id: string, dto: UpdateMenuDto, user: any) {
    const menu = await this.prisma.menu.update({
      where: { id },
      data: dto,
    });

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,
      userId: user?.id,
      action: 'MENU_UPDATED',
      entityType: 'Menu',
      entityId: menu.id,
      entityName: menu.title,
      metadata: dto,
      ipAddress: user?.ip,
      userAgent: user?.userAgent,
      notify: false,
      mail: false,
    });

    return menu;
  }

  async remove(id: string, user: any) {
    const menu = await this.prisma.menu.delete({ where: { id } });

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,
      userId: user?.id,
      action: 'MENU_DELETED',
      entityType: 'Menu',
      entityId: menu.id,
      entityName: menu.title,
      metadata: menu,
      ipAddress: user?.ip,
      userAgent: user?.userAgent,
      notify: false,
      mail: false,
    });

    return menu;
  }
}