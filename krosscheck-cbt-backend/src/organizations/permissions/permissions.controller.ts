// src/permissions/permissions.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { AssignPermissionDto } from './dto/assign-permission.dto';

@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)

@Controller('orgs')
export class PermissionsController {
  constructor(private readonly perms: PermissionsService) {}

  // ===== SYSTEM + ORG Listing =====

  // GET /orgs/:orgId/permissions?includeSystem=true
  @Permissions('PERMISSION_READ')
  @Get(':orgId/permissions')
  async list(@Param('orgId') orgId: string, @Query('includeSystem') includeSystem = 'true') {
    const orgPerms = await this.perms.listOrgPermissions(orgId);
    if (includeSystem === 'true') {
      const sysPerms = await this.perms.listSystemPermissions();
      return { system: sysPerms, org: orgPerms };
    }
    return { org: orgPerms };
  }

  // ===== ORG custom permissions CRUD =====

  @Permissions('PERMISSION_CREATE')
  @Post(':orgId/permissions')
  async createOrgPermission(@Param('orgId') orgId: string, @Body() dto: CreatePermissionDto, @Req() req: any) {
    return this.perms.createOrgPermission(orgId, req.user.id, dto, req);
  }

  @Permissions('PERMISSION_UPDATE')
  @Patch(':orgId/permissions/:permissionId')
  async updateOrgPermission(
    @Param('orgId') orgId: string,
    @Param('permissionId') permissionId: string,
    @Body() dto: UpdatePermissionDto,
    @Req() req: any,
  ) {
    return this.perms.updateOrgPermission(orgId, permissionId, req.user.id, dto, req);
  }

  @Permissions('PERMISSION_DELETE')
  @Delete(':orgId/permissions/:permissionId')
  async deleteOrgPermission(
    @Param('orgId') orgId: string,
    @Param('permissionId') permissionId: string,
    @Req() req: any,
  ) {
    return this.perms.deleteOrgPermission(orgId, permissionId, req.user.id, req);
  }

  // ===== Role assignments =====

  @Permissions('PERMISSION_ASSIGN')
  @Get(':orgId/roles/:roleId/permissions')
  async listRolePermissions(@Param('orgId') orgId: string, @Param('roleId') roleId: string) {
    return this.perms.listRolePermissions(orgId, roleId);
  }

  @Permissions('PERMISSION_ASSIGN')
  @Post(':orgId/roles/:roleId/permissions')
  async assignPermission(
    @Param('orgId') orgId: string,
    @Param('roleId') roleId: string,
    @Body() dto: AssignPermissionDto,
    @Req() req: any,
  ) {
    return this.perms.assignPermissionToRole(orgId, roleId, dto.permissionId, req.user.id, req);
  }

  @Permissions('PERMISSION_ASSIGN')
  @Delete(':orgId/roles/:roleId/permissions/:permissionId')
  async removePermission(
    @Param('orgId') orgId: string,
    @Param('roleId') roleId: string,
    @Param('permissionId') permissionId: string,
    @Req() req: any,
  ) {
    return this.perms.removePermissionFromRole(orgId, roleId, permissionId, req.user.id, req);
  }
}
