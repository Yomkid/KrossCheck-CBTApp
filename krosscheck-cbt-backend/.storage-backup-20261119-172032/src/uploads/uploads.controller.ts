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
import { Request, Response } from 'express';
import { join } from 'path';
import * as fs from 'fs';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) { }

  // 📌 Upload a file
  // uploads.controller.ts - FIXED
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request
  ) {
    if (!file) throw new BadRequestException('No file provided');

    const orgId = req.body.orgId || req.query.orgId || req['user']?.orgId;
    const userId = req['user']?.id;

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    const created = await this.uploadsService.uploadFile(orgId, userId, file, req);

    // ✅ Return the complete service response
    return {
      success: 1,
      ...created  // Spread all properties from service
    };
  }

  // 📌 List uploads (from DB, not static)
  @Get()
  async list(
    @Req() req: Request,
    @Query('orgId') queryOrgId?: string,
  ) {
    const userId = req['user']?.sub || req['user']?.id;
    const orgId = queryOrgId;

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    return this.uploadsService.list(orgId);
  }

  // 📌 Delete an upload
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Req() req: Request,
    @Query('orgId') queryOrgId?: string,
  ) {
    const userId = req['user']?.sub || req['user']?.id;
    const orgId = queryOrgId;

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    return this.uploadsService.remove(orgId, id, userId, req);
  }

  // 📌 Serve file by ID (DB lookup → static file read)
  @Get('files/:id')
  async serveFile(@Param('id') id: string, @Res() res: Response) {
    const upload = await this.uploadsService.getById(id);
    if (!upload) throw new NotFoundException('File not found');

    // If file is in local storage
    if (!upload.url.startsWith('http')) {
      const filePath = join(process.cwd(), 'uploads', upload.url.split('/').pop()!);
      if (!fs.existsSync(filePath)) throw new NotFoundException('File missing on disk');
      return res.sendFile(filePath);
    }

    // If file is remote (e.g. S3), just redirect
    return res.redirect(upload.url);
  }
}
