// src/content/attachments/attachments.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { ContentAttachmentsService } from './attachments.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@ApiTags('content-attachments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
@Controller('orgs/:orgId/content/:contentId/attachments')
export class ContentAttachmentsController {
  constructor(private readonly attachmentsService: ContentAttachmentsService) {}

  @Post()
  @Permissions('content:update')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAttachment(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    return this.attachmentsService.addAttachment(
      contentId,
      file,
      req.user.id,
      orgId,
      req,
    );
  }

  @Post('bulk')
  @Permissions('content:update')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 10)) // Max 10 files
  async uploadMultipleAttachments(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: any,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    return this.attachmentsService.addMultipleAttachments(
      contentId,
      files,
      req.user.id,
      orgId,
      req,
    );
  }

  @Get()
  @Permissions('content:read')
  async getAttachments(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
  ) {
    return this.attachmentsService.getAttachments(contentId, orgId);
  }

  @Get(':attachmentId/download')
  @Permissions('content:read')
  async getDownloadUrl(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @Param('attachmentId') attachmentId: string,
  ) {
    return this.attachmentsService.getDownloadUrl(attachmentId, contentId, orgId);
  }

  @Delete(':attachmentId')
  @Permissions('content:update')
  async deleteAttachment(
    @Param('orgId') orgId: string,
    @Param('contentId') contentId: string,
    @Param('attachmentId') attachmentId: string,
    @Req() req: any,
  ) {
    return this.attachmentsService.deleteAttachment(
      attachmentId,
      contentId,
      orgId,
      req.user.id,
      req,
    );
  }
}