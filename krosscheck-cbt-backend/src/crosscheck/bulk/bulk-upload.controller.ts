// /src/crosscheck/bulk/bulk-upload.controller.ts

import {
  Controller, Post, UseGuards, UseInterceptors,
  UploadedFile, Body, BadRequestException, Get, Param, Res, Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { BulkUploadService } from './bulk-upload.service';
import { PrismaService } from '../../prisma/prisma.service'; // Add this import
import { memoryStorage } from 'multer';

@Controller('crosscheck/bulk')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class BulkUploadController {
  constructor(
    private readonly bulkUploadService: BulkUploadService,
    private readonly prisma: PrismaService, // Add prisma service
  ) { }

  // Column definitions
  private readonly subjectFields = ['name', 'code', '?isGlobalCompulsory', '?status'];
  private readonly courseFields = ['name', 'category', '?description', '?status'];
  private readonly schoolFields = ['name', 'categoryCode', 'ownership', '?status'];
  private readonly cutoffFields = ['schoolName', 'courseName', 'admissionYear', 'cutoffScore'];

  @Post('subjects')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkSubjects(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, this.subjectFields);
    return this.bulkUploadService.importSubjects(rows);
  }

  @Post('courses')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkCourses(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, this.courseFields);
    return this.bulkUploadService.importCourses(rows);
  }

  @Post('schools')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkSchools(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(file, jsonData, this.schoolFields);
    return this.bulkUploadService.importSchools(rows);
  }

  @Post('cutoffs')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async bulkCutoffs(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
    @Body('admissionYearId') admissionYearId?: string,
  ) {
    let rows = await this.bulkUploadService.parseFile(file, jsonData, this.cutoffFields);

    // If year is provided in the request body (from dropdown)
    if (admissionYearId && rows.length > 0) {
      // Validate that the year exists
      const year = await this.prisma.admissionYear.findUnique({
        where: { id: admissionYearId }
      });
      if (!year) throw new BadRequestException('Invalid admission year');

      // Add the year to each row if not present
      rows = rows.map(row => ({
        ...row,
        admissionYear: row.admissionYear || year.year,
      }));
    }

    return this.bulkUploadService.importCutoffs(rows);
  }

  // Download template for any entity
  @Get('template/:entity')
  async downloadTemplate(
    @Param('entity') entity: string,
    @Res() res: Response,
  ) {
    const template = this.bulkUploadService.getTemplate(entity as any);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${entity}-template.csv`);
    res.send(template);
  }
}