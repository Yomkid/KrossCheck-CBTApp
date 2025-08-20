// src/organizations/organization.controller.ts
import { Controller, Post, Body, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // or your auth guard
import { Request } from 'express';

// Extend Express Request interface to include 'user'
declare module 'express' {
  interface Request {
    user?: any;
  }
}

@Controller('orgs')
export class OrganizationsController {
  constructor(private readonly orgService: OrganizationsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async createOrganization(@Req() req: Request, @Body() dto: CreateOrganizationDto) {
    const userId = req.user?.id; // make sure your JWT strategy sets req.user
    if (!userId) {
      throw new BadRequestException('Authenticated user not found on request');
    }

    return this.orgService.createOrgByUser(userId, dto, req);
  }
}
