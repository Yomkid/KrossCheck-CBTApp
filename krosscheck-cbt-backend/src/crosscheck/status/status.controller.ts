// /src/crosscheck/controllers/status.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { StatusService } from './status.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@Controller('crosscheck/status')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
// @Permissions('status:read') // Assuming 'status:read' is the required permission to read status
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

  @Get()
  async getStatus() {
    return this.statusService.getStatus();
  }
}