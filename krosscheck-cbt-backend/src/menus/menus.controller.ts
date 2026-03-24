import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Patch,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { MenusService } from './menus.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  // ── GET /menus/my ──────────────────────────────────────────────────────────
  @Get('my')
  @UseGuards(JwtAuthGuard)
  getMyMenus(@Req() req: any) {
    return this.menusService.getMenusForUser(req.user);
  }

  // ── GET /menus/all — system admin management/toggle tab ───────────────────
  @Get('all')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_UPDATE')
  getAllMenus() {
    return this.menusService.getAllMenus();
  }

  // ── GET /menus/catalogue ───────────────────────────────────────────────────
  @Get('catalogue')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_READ')
  getCatalogue(@Query('orgId') orgId: string) {
    return this.menusService.getMenuCatalogue(orgId);
  }

  // ── GET /menus/org-permission ──────────────────────────────────────────────
  @Get('org-permission')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_READ')
  getOrgMenuPermission(@Query('orgId') orgId: string) {
    return this.menusService.getOrgMenuPermission(orgId);
  }

  // ── GET /menus/roles/:roleId/assignments ───────────────────────────────────
  @Get('roles/:roleId/assignments')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_ORG_UPDATE')
  getRoleMenuAssignments(
    @Param('roleId') roleId: string,
    @Query('orgId') orgId: string,
  ) {
    return this.menusService.getRoleMenuAssignments(roleId, orgId);
  }

  // ── GET /menus/:id/overrides ───────────────────────────────────────────────
  // Returns all visibility overrides for a specific menu.
  @Get(':id/overrides')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_UPDATE')
  getMenuOverrides(@Param('id') id: string) {
    return this.menusService.getMenuOverrides(id);
  }

  // ── GET /menus/:id ─────────────────────────────────────────────────────────
  @Get(':id')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_READ')
  findOne(@Param('id') id: string) {
    return this.menusService.findOne(id);
  }

  // ── POST /menus ────────────────────────────────────────────────────────────
  @Post()
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_CREATE')
  create(@Body() dto: CreateMenuDto, @Req() req: any) {
    return this.menusService.create(dto, {
      id:        req.user.id,
      ip:        req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  // ── POST /menus/roles/:roleId/assign ───────────────────────────────────────
  @Post('roles/:roleId/assign')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_ORG_UPDATE')
  assignMenusToRole(
    @Param('roleId') roleId: string,
    @Body() body: { menuIds: string[]; orgId: string },
    @Req() req: any,
  ) {
    return this.menusService.assignMenusToRole(
      body.orgId, roleId, body.menuIds, req.user.id,
    );
  }

  // ── POST /menus/:id/overrides ──────────────────────────────────────────────
  // Create or update a visibility override for a menu.
  // Body: { scope: 'platform' | 'org', orgId?: string, isVisible: boolean, reason?: string }
  @Post(':id/overrides')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_UPDATE')
  setMenuOverride(
    @Param('id') id: string,
    @Body() body: {
      scope: 'platform' | 'org';
      orgId?: string;
      isVisible: boolean;
      reason?: string;
    },
    @Req() req: any,
  ) {
    return this.menusService.setMenuOverride(id, body, req.user.id);
  }

  // ── PUT /menus/:id ─────────────────────────────────────────────────────────
  @Put(':id')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_ORG_UPDATE')
  update(@Param('id') id: string, @Body() dto: UpdateMenuDto, @Req() req: any) {
    return this.menusService.update(id, dto, {
      id:        req.user.id,
      ip:        req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  // ── PATCH /menus/roles/:roleId/toggle ──────────────────────────────────────
  @Patch('roles/:roleId/toggle')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_ORG_UPDATE')
  toggleRoleMenu(
    @Param('roleId') roleId: string,
    @Body() body: { menuId: string; orgId: string; isActive: boolean },
  ) {
    return this.menusService.toggleRoleMenu(
      body.orgId, roleId, body.menuId, body.isActive,
    );
  }

  // ── PATCH /menus/org-permission ────────────────────────────────────────────
  @Patch('org-permission')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_CREATE')
  setOrgMenuPermission(
    @Body() body: { orgId: string; canCreateMenu: boolean },
    @Req() req: any,
  ) {
    return this.menusService.setOrgMenuPermission(
      body.orgId, body.canCreateMenu, req.user.id,
    );
  }

  // ── DELETE /menus/:id/overrides ────────────────────────────────────────────
  // Remove a visibility override — restores the menu to its base isVisible state.
  // Body: { scope: 'platform' | 'org', orgId?: string }
  @Delete(':id/overrides')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_UPDATE')
  removeMenuOverride(
    @Param('id') id: string,
    @Body() body: { scope: 'platform' | 'org'; orgId?: string },
  ) {
    return this.menusService.removeMenuOverride(id, body.scope, body.orgId);
  }

  // ── DELETE /menus/:id ──────────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_ORG_DELETE')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.menusService.remove(id, {
      id:        req.user.id,
      ip:        req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}