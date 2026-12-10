// src/organizations/organization.controller.ts
import { Controller, Post, Body, Req, UseGuards, BadRequestException, Get, Param, Patch } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // or your auth guard
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Request } from 'express';
import { RegisterOrgWithPlanDto } from './dto/register-org-with-plan.dto';

// Extend Express Request interface to include 'user'
declare module 'express' {
  interface Request {
    user?: any;
  }
}

@Controller('orgs')
export class OrganizationsController {
  constructor(private readonly orgService: OrganizationsService) { }

  // @UseGuards(JwtAuthGuard)
  // @Post()
  // async createOrganization(@Req() req: Request, @Body() dto: CreateOrganizationDto) {
  //   const userId = req.user?.id; // make sure your JWT strategy sets req.user
  //   if (!userId) {
  //     throw new BadRequestException('Authenticated user not found on request');
  //   }

  //   return this.orgService.createOrgByUser(userId, dto, req);
  // }

  // new endpoint — self-serve, any authenticated user
  @UseGuards(JwtAuthGuard)
  @Post('register-with-plan')
  async registerOrganizationWithPlan(@Req() req: Request, @Body() dto: RegisterOrgWithPlanDto) {
    const userId = req.user?.id;
    if (!userId) throw new BadRequestException('Authenticated user not found on request');
    return this.orgService.registerOrganizationWithPlan(userId, dto, req);
  }

  // existing endpoint — gate to admins only
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_CREATE')
  @Post()
  async createOrganization(@Req() req: Request, @Body() dto: CreateOrganizationDto) {
    const userId = req.user?.id;
    if (!userId) throw new BadRequestException('Authenticated user not found on request');
    return this.orgService.createOrgByUser(userId, dto, req);
  }



  @UseGuards(JwtAuthGuard, OrgContextGuard)
  @Get('me')
  getMyOrg(@Req() req) {
    return {
      org: req.activeOrg,
      role: req.activeRole,
      isDefault: req.membership.isDefault,
    };
  }

  @Get(':orgId/roles')
  async getRoles(@Param('orgId') orgId: string) {
    return this.orgService.getRoles(orgId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('system')
  async getSystemOrg() {
    return this.orgService.getSystemOrg();
  }


  // Add this endpoint — system admin only, returns ALL orgs excluding system org
  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_CREATE')
  @Get('all')
  async listAllOrgs() {
    return this.orgService.getAllOrganizations();
  }

  @UseGuards(JwtAuthGuard)
  @Get(':orgId')
  async getOrganization(@Param('orgId') orgId: string, @Req() req) {
    return this.orgService.getOrganizationWithRoles(orgId, req.user.id);
  }



  @UseGuards(JwtAuthGuard)
  @Get()
  async listUserOrgs(@Req() req: Request) {
    const userId = req.user?.id;
    return this.orgService.getUserOrganizations(userId);
  }


  // @UseGuards(JwtAuthGuard)
  // @Patch(':orgId/switch')
  // async switchActiveOrg(@Param('orgId') orgId: string, @Req() req: Request) {
  //   const userId = req.user?.id;
  //   return this.orgService.switchActiveOrganization(userId, orgId);
  // }

  @UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
  @Permissions('EXAM_READ')
  @Get(':orgId/stats')
  async getDashboardStats(@Param('orgId') orgId: string) {
    return this.orgService.getDashboardStats(orgId);
  }


}
