// src/content/versions/versions.controller.ts
import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { VersionsService } from './versions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';

@ApiTags('content-versions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/content/:contentId/versions')
export class VersionsController {
  constructor(private readonly versionsService: VersionsService) {}

  @Get()
  getVersions(@Param('orgId') orgId: string, @Param('contentId') contentId: string) {
    return this.versionsService.getVersions(contentId, orgId);
  }

  @Get(':version')
  getVersion(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @Param('version') version: string,
  ) {
    return this.versionsService.getVersion(contentId, parseInt(version), orgId);
  }

  @Post('restore/:version')
  restoreVersion(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @Param('version') version: string,
    @Req() req: any,
  ) {
    return this.versionsService.restoreVersion(contentId, parseInt(version), req.user.id, orgId);
  }

  @Get('compare/:version1/:version2')
  compareVersions(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @Param('version1') version1: string,
    @Param('version2') version2: string,
  ) {
    return this.versionsService.compareVersions(
      contentId,
      parseInt(version1),
      parseInt(version2),
      orgId,
    );
  }
}