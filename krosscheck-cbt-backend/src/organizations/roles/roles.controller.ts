import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { RoleService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { OrgContextGuard } from 'src/auth/guards/org-context.guard';
import { PermissionsGuard } from 'src/auth/guards/permissions.guard';
import { Permissions } from 'src/auth/decorators/permissions.decorator';

@Controller('orgs')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post(':orgId/roles')
  @Permissions('ROLE_CREATE')
  async createRole(
    @Param('orgId') orgId: string,
    @Body() dto: CreateRoleDto,
    @Req() req: any,
  ) {
    return this.roleService.createRole(orgId, dto, req.user.id);
  }

  @Get(':orgId/roles')
  @Permissions('ROLE_READ')
  async listRoles(@Param('orgId') orgId: string) {
    return this.roleService.listRoles(orgId);
  }

  @Patch(':orgId/roles/:roleId')
  @Permissions('ROLE_UPDATE')
  async updateRole(
    @Param('orgId') orgId: string,
    @Param('roleId') roleId: string,
    @Body() dto: UpdateRoleDto,
    @Req() req: any,
  ) {
    return this.roleService.updateRole(orgId, roleId, dto, req.user.id);
  }

  @Delete(':orgId/roles/:roleId')
  @Permissions('ROLE_DELETE')
  async deleteRole(
    @Param('orgId') orgId: string,
    @Param('roleId') roleId: string,
    @Req() req: any,
  ) {
    return this.roleService.deleteRole(orgId, roleId, req.user.id);
  }
}
