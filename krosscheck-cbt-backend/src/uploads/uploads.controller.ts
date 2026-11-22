import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UploadedFile,
  UseInterceptors,
  Req,
  BadRequestException,
  UseGuards,
  Query,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadsService } from './uploads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StorageService } from '../storage/storage.service';
import { Request, Response } from 'express';
import { access } from 'fs/promises';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(
    private readonly uploadsService: UploadsService,
    private readonly storage: StorageService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    if (!file) throw new BadRequestException('No file provided');

    const orgId = req.body.orgId || req.query.orgId || req['user']?.orgId;
    const userId = req['user']?.id || req['user']?.sub;

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    const created = await this.uploadsService.uploadFile(
      orgId,
      userId,
      file,
      req,
    );

    return {
      success: 1,
      ...created,
    };
  }

  @Get()
  async list(
    @Req() req: Request,
    @Query('orgId') queryOrgId?: string,
  ) {
    const userId = req['user']?.sub || req['user']?.id;
    const orgId = queryOrgId || req['user']?.orgId;

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    return this.uploadsService.list(orgId);
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Req() req: Request,
    @Query('orgId') queryOrgId?: string,
  ) {
    const userId = req['user']?.sub || req['user']?.id;
    const orgId = queryOrgId || req['user']?.orgId;

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    return this.uploadsService.remove(orgId, id, userId, req);
  }

  @Get('files/:id')
  async serveFile(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const upload = await this.uploadsService.getByIdWithPastQuestion(id);
    // Past Question files are accessible only after admin approval.
    if (
      upload.pastQuestion &&
      upload.pastQuestion.status !== 'APPROVED'
    ) {
      throw new NotFoundException('File not found');
    }

    const provider = upload.storageProvider || 'local';

    // This endpoint is authenticated. For organization-owned files, ensure
    // the caller belongs to the same active organization when one is present.
    const callerOrgId = req['user']?.orgId;
    if (upload.orgId && callerOrgId && upload.orgId !== callerOrgId) {
      throw new NotFoundException('File not found');
    }

    const localPath = this.storage.getLocalPath(provider, upload.url);

    if (localPath) {
      try {
        await access(localPath);
      } catch {
        throw new NotFoundException('File missing from local storage');
      }

      res.setHeader('Content-Type', upload.mimetype || 'application/octet-stream');
      return res.sendFile(localPath);
    }

    const signedUrl = await this.storage.getReadUrl(provider, upload.url);
    return res.redirect(signedUrl);
  }
}
