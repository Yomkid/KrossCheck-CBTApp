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
  ) { }

  // Create menu - STANDARD VERSION (no recursion issues)
  async create(dto: CreateMenuDto, user: any) {
    // Create the main menu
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

    // Create children if they exist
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

    // Return the menu with children
    return this.prisma.menu.findUnique({
      where: { id: menu.id },
      include: { children: true },
    });
  }

  // Helper method to create children (separate from main create to avoid recursion)
  private async createChildren(parentId: string, children: any[], user: any) {
    for (const child of children) {
      await this.prisma.menu.create({
        data: {
          title: child.title,
          path: child.path,
          icon: child.icon,
          orgId: child.orgId,
          permissionId: child.permissionId,
          parentId: parentId, // Set the parent relationship
          order: child.order ?? 0,
          isVisible: child.isVisible ?? true,
        },
      });
    }
  }

  // ✅ Get menus for a user with org + permissions check
  // ✅ Get menus for a user with system admin support - FIXED VERSION
  // src/menus/menus.service.ts

  async getMenusForUser(user: any) {
    // 1. Fetch user memberships WITH organization data
    const userMemberships = await this.prisma.membership.findMany({
      where: { userId: user.id },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true }
            }
          }
        },
        org: {
          select: { id: true, isSystem: true }
        }
      }
    });

    // 2. Get ALL permissions from all user's roles
    const allowedPermissions = userMemberships.flatMap(membership =>
      membership.role.rolePermissions.map(rp => rp.permission.name)
    );

    // 3. ⭐ NEW: Check if user has system menu permissions
    const hasSystemMenuAccess = allowedPermissions.some(p =>
      p === 'MENU_SYSTEM_CREATE' ||
      p === 'MENU_SYSTEM_UPDATE' ||
      p === 'MENU_SYSTEM_DELETE'
    );

    // 4. Get user's current organization ID
    const userOrgId = user.orgId;

    // 5. ⭐ NEW: Build menu query based on PERMISSIONS, not org
    let menuWhereClause: any;

    if (hasSystemMenuAccess) {
      // Has MENU_SYSTEM_* permissions: sees global + system menus
      menuWhereClause = {
        OR: [
          { orgId: null }, // Global menus
          { org: { isSystem: true } } // System organization menus
        ],
        isVisible: true
      };
    } else {
      // No MENU_SYSTEM_* permissions: sees global + their org menus (excluding system)
      menuWhereClause = {
        OR: [
          { orgId: null }, // Global menus
          {
            AND: [
              { orgId: userOrgId }, // Current org menus
              {
                OR: [
                  { org: { isSystem: false } }, // Exclude system org menus
                  { org: null } // Handle case where org relation might be null
                ]
              }
            ]
          }
        ],
        isVisible: true
      };
    }

    // 6. Fetch menus with proper filtering
    const menus = await this.prisma.menu.findMany({
      where: menuWhereClause,
      include: {
        children: {
          where: { isVisible: true },
          include: {
            permission: true,
            children: {
              where: { isVisible: true },
              include: { permission: true }
            }
          }
        },
        permission: true,
        org: {
          select: { isSystem: true }
        }
      },
      orderBy: { order: 'asc' },
    });

    // 7. Filter menus by user permissions
    const filteredMenus = menus.filter(menu => {
      if (!menu.permission) return true;
      return allowedPermissions.includes(menu.permission.name);
    });

    // 8. Filter children by permissions recursively
    const menusWithFilteredChildren = filteredMenus.map(menu => ({
      ...menu,
      children: menu.children.filter(child => {
        if (!child.permission) return true;
        return allowedPermissions.includes(child.permission.name);
      }).map(child => ({
        ...child,
        children: child.children?.filter(grandchild => {
          if (!grandchild.permission) return true;
          return allowedPermissions.includes(grandchild.permission.name);
        }) || []
      }))
    }));

    // 9. Return organized menus
    return {
      globalMenus: menusWithFilteredChildren.filter(m => m.orgId === null),
      orgMenus: menusWithFilteredChildren.filter(m =>
        m.orgId === userOrgId && !m.org?.isSystem
      ),
      systemMenus: hasSystemMenuAccess
        ? menusWithFilteredChildren.filter(m => m.org?.isSystem)
        : [],
      allMenus: menusWithFilteredChildren
    };
  }

  // Get single menu
  async findOne(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: { children: true, permission: true },
    });
    if (!menu) throw new NotFoundException('Menu not found');
    return menu;
  }

  // Update menu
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

  // Delete menu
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