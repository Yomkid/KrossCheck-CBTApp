// src/content/content.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ContentService } from './content.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { CreateContentDto, UpdateContentDto, ContentResponseDto } from './dto/content.dto';
import { PrismaService } from '../prisma/prisma.service';


@ApiTags('content')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/content')
export class ContentController {
  constructor(
    private readonly contentService: ContentService,
        private readonly prisma: PrismaService,
    
  ) { }

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create new content' })
  @ApiResponse({ status: 201, type: ContentResponseDto })
  @Permissions('content:create')
  async createContent(
    @Param('orgId') orgId: string,
    @Body() data: CreateContentDto,
    @Req() req: any,
  ) {
    return this.contentService.createContent(data, req.user.id, orgId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all content' })
  @ApiResponse({ status: 200, type: [ContentResponseDto] })
  @Permissions('content:read')
  async getContent(
    @Param('orgId') orgId: string,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('contentType') contentType?: string,
  ) {
    return this.contentService.getContent(orgId, {
      categoryId,
      status: status as any,
      search,
      contentType,
    });
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get content by ID' })
  @ApiResponse({ status: 200, type: ContentResponseDto })
  @Permissions('content:read')
  async getContentById(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.contentService.getContentById(id, orgId);
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get published content by slug' })
  @ApiResponse({ status: 200, type: ContentResponseDto })
  async getContentBySlug(
    @Param('orgId') orgId: string,
    @Param('slug') slug: string,
  ) {
    return this.contentService.getContentBySlug(slug, orgId);
  }

  

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update content' })
  @ApiResponse({ status: 200, type: ContentResponseDto })
  @Permissions('content:update')
  async updateContent(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Body() data: UpdateContentDto,
    @Req() req: any,
  ) {
    return this.contentService.updateContent(id, data, req.user.id, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete content' })
  @ApiResponse({ status: 200 })
  @Permissions('content:delete')
  async deleteContent(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.contentService.deleteContent(id, orgId);
  }

  @Get(':id/versions')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get content versions' })
  @ApiResponse({ status: 200 })
  @Permissions('content:read')
  async getVersions(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.contentService.getVersions(id, orgId);
  }

  @Post(':id/restore/:version')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Restore a previous version' })
  @ApiResponse({ status: 200 })
  @Permissions('content:update')
  async restoreVersion(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Param('version') version: string,
    @Req() req: any,
  ) {
    return this.contentService.restoreVersion(id, parseInt(version), req.user.id, orgId);
  }

  // src/content/content.controller.ts - Add this endpoint

  @Get(':id/raw')
  @ApiOperation({ summary: 'Get raw content data for debugging' })
  async getRawContent(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    const content = await this.prisma.content.findFirst({
      where: { id, orgId },
    });

    if (!content) {
      throw new Error('Content not found');
    }

    return {
      id: content.id,
      title: content.title,
      bodyType: typeof content.body,
      bodyIsString: typeof content.body === 'string',
      bodyRaw: content.body,
      bodyStringified: JSON.stringify(content.body),
      bodyPreview: typeof content.body === 'string'
        ? content.body.substring(0, 500)
        : JSON.stringify(content.body).substring(0, 500)
    };
  }
}