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

  // Create menu
  async create(dto: CreateMenuDto, user: any) {
    const menu = await this.prisma.menu.create({ data: dto });

    await this.auditLogs.log({
      orgId: menu.orgId ?? undefined,   // ✅ fix here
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

    return menu;
  }

  // Get menus for a user
  async getMenusForUser(user: any) {
    return this.prisma.menu.findMany({
      where: {
        OR: [
          { orgId: user.orgId ?? undefined },
          { orgId: null },
        ],
        isVisible: true,
      },
      include: { children: true },
      orderBy: { order: 'asc' },
    });
  }

  // Get single menu
  async findOne(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: { children: true },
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
      orgId: menu.orgId ?? undefined,   // ✅ fix here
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
      orgId: menu.orgId ?? undefined,   // ✅ fix here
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
