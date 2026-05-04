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
import { PrismaService } from '../../prisma/prisma.service';
import { memoryStorage } from 'multer';

@Controller('crosscheck/bulk')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class BulkUploadController {
  constructor(
    private readonly bulkUploadService: BulkUploadService,
    private readonly prisma: PrismaService,
  ) { }

  // Column definitions
  private readonly subjectFields = ['name', 'code', '?isGlobalCompulsory', '?status'];
  private readonly courseFields = ['name', 'category', '?description', '?status'];
  private readonly schoolFields = ['name', 'categoryCode', 'ownership', '?status'];
  private readonly cutoffFields = ['schoolName', 'courseName', 'admissionYear', 'cutoffScore'];

  // ============================================
  // SPECIFIC ROUTES FIRST (before dynamic :entity)
  // ============================================

  @Get('template/course-requirements')
  async downloadCourseRequirementsTemplate(@Res() res: Response) {
    const csv = this.bulkUploadService.getCourseRequirementsTemplate();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=course-requirements-template.csv');
    res.send(csv);
  }

  @Get('template/course-cutoffs')
  async downloadCourseCutoffsTemplate(@Res() res: Response) {
    const csv = 'courseName,recommendedScore\nComputer Science,180\nAccountancy,150\nMass Communication,160';
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=course-cutoffs-template.csv');
    res.send(csv);
  }

  // ============================================
  // DYNAMIC ROUTE LAST
  // ============================================

  @Get('template/:entity')
  async downloadTemplate(
    @Param('entity') entity: string,
    @Res() res: Response,
  ) {
    let template: string;

    if (entity === 'subjects') {
      template = this.bulkUploadService.getTemplate('subjects');
    } else if (entity === 'courses') {
      template = this.bulkUploadService.getTemplate('courses');
    } else if (entity === 'schools') {
      template = this.bulkUploadService.getTemplate('schools');
    } else if (entity === 'cutoffs') {
      template = this.bulkUploadService.getTemplate('cutoffs');
    } else {
      template = this.bulkUploadService.getTemplate(entity as any);
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${entity}-template.csv`);
    res.send(template);
  }

  // ============================================
  // POST ROUTES
  // ============================================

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

    if (admissionYearId && rows.length > 0) {
      const year = await this.prisma.admissionYear.findUnique({
        where: { id: admissionYearId }
      });
      if (!year) throw new BadRequestException('Invalid admission year');

      rows = rows.map(row => ({
        ...row,
        admissionYear: row.admissionYear || year.year,
      }));
    }

    return this.bulkUploadService.importCutoffs(rows);
  }

  @Post('course-requirements')
  @UseInterceptors(FileInterceptor('file'))
  async importCourseRequirements(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(
      file,
      jsonData,
      ['courseName']
    );

    const result = await this.bulkUploadService.importCourseRequirements(rows);

    return {
      success: true,
      message: `Processed ${result.processed} of ${result.total} courses`,
      summary: {
        processed: result.processed,
        skipped: result.skipped,
        total: result.total,
      },
      errors: result.errors.slice(0, 20),
      details: result.details,
    };
  }

  @Post('course-cutoffs')
  @UseInterceptors(FileInterceptor('file'))
  async bulkCourseCutoffs(
    @UploadedFile() file: Express.Multer.File,
    @Body('data') jsonData?: string,
  ) {
    const rows = await this.bulkUploadService.parseFile(
      file,
      jsonData,
      ['courseName', 'recommendedScore']
    );
    return this.bulkUploadService.importCourseCutoffs(rows);
  }
}