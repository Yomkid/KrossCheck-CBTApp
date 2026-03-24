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
  async getMenusForUser(user: any) {
    // 1. Fetch user permissions
    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId: user.roleId },
      include: { permission: true },
    });
    const allowedPermissions = rolePermissions.map(rp => rp.permission.name);

    // 2. Fetch all menus (global + org-specific)
    const menus = await this.prisma.menu.findMany({
      where: {
        OR: [
          { orgId: user.orgId ?? undefined },
          { orgId: null }, // global menus
        ],
        isVisible: true,
      },
      include: {
        children: {
          include: { permission: true, children: true },
        },
        permission: true,
      },
      orderBy: { order: 'asc' },
    });

    // 3. Recursive filter by permission
    const filterMenus = (list: any[]) =>
      list
        .filter(menu => {
          // If no permission required → visible
          if (!menu.permission) return true;
          return allowedPermissions.includes(menu.permission.name);
        })
        .map(menu => ({
          ...menu,
          children: filterMenus(menu.children || []),
        }));

    const filtered = filterMenus(menus);

    // 4. Split global vs org menus for frontend convenience
    const globalMenus = filtered.filter(m => m.orgId === null);
    const orgMenus = filtered.filter(m => m.orgId === user.orgId);

    return {
      globalMenus,
      orgMenus,
      allMenus: filtered, // optional full set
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