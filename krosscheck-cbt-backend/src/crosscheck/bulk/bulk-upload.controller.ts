// /src/crosscheck/bulk/bulk-upload.controller.ts
import {
  Controller, Post, UseGuards, UseInterceptors,
  UploadedFile, Body, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { BulkUploadService } from './bulk-upload.service';
import { memoryStorage } from 'multer';

@Controller('crosscheck/bulk')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class BulkUploadController {
  constructor(private readonly bulkUploadService: BulkUploadService) {}

  @Post('subjects')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkSubjects(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, subjectFields);
    return this.bulkUploadService.importSubjects(rows);
  }

  @Post('courses')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkCourses(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, courseFields);
    return this.bulkUploadService.importCourses(rows);
  }

  @Post('schools')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkSchools(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, schoolFields);
    return this.bulkUploadService.importSchools(rows);
  }

  @Post('cutoffs')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkCutoffs(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, cutoffFields);
    return this.bulkUploadService.importCutoffs(rows);
  }

  // Download template for any entity
  @Post('template/:entity')
  getTemplate() {
    // handled by service — returns CSV string
  }
}

// Column definitions — what headers are expected in each format
const subjectFields = ['name', 'code', 'isGlobalCompulsory'];
const courseFields  = ['name', 'category', 'description'];
const schoolFields  = ['name', 'categoryCode', 'ownership'];
const cutoffFields  = ['schoolName', 'courseName', 'admissionYear', 'cutoffScore'];