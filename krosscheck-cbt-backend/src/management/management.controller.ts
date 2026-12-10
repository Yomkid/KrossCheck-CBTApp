import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { ManagementService } from './management.service';

@Controller('management')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class ManagementController {
  constructor(
    private readonly managementService: ManagementService,
  ) {}

  @Get('context')
  getContext(@Req() request: any) {
    return this.managementService.getContext(request);
  }
}
