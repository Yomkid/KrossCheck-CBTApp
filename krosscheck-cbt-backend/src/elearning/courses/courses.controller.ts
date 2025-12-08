import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Req,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto'; // Consider creating this
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard'; // Added based on your pattern
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { BulkCreateCourseDto } from './dto/bulk-create-course.dto'; // Consider creating this
import * as xlsx from 'xlsx';
import * as csv from 'csv-parse/sync';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) { }

  // 📌 List courses
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_READ')
  @Get()
  async list(
    @Param('orgId') orgId: string,
    @Query() query: QueryCoursesDto, // Create this DTO or use PaginationDto
  ) {
    return this.coursesService.list(orgId, query);
  }

  // 📌 Create course
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CREATE')
  @Post()
  async create(
    @Param('orgId') orgId: string,
    @Body() dto: CreateCourseDto,
    @Req() req: any,
  ) {
    return this.coursesService.create(orgId, req.user.id, dto);
  }

  // 📌 Bulk upload JSON
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CREATE')
  @Post('bulk')
  async bulkUploadJson(
    @Param('orgId') orgId: string,
    @Body() dto: BulkCreateCourseDto,
    @Req() req: any,
  ) {
    return this.coursesService.bulkCreate(orgId, req.user.id, dto);
  }

  // 📌 Bulk upload via CSV/Excel
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CREATE')
  @Post('bulk/file')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadFile(
    @Param('orgId') orgId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');

    let rows: any[] = [];

    if (file.originalname.endsWith('.csv')) {
      rows = csv.parse(file.buffer.toString(), {
        columns: true,
        skip_empty_lines: true,
      });
    } else if (file.originalname.endsWith('.xlsx') || file.originalname.endsWith('.xls')) {
      const workbook = xlsx.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
    } else {
      throw new BadRequestException('Unsupported file type');
    }

    const dto: BulkCreateCourseDto = {
      courses: rows.map((row) => ({
        title: row.title,
        description: row.description || undefined,
        thumbnail: row.thumbnail || undefined,
        level: row.level || undefined,
        duration: row.duration ? Number(row.duration) : undefined,
        price: row.price ? Number(row.price) : undefined,
        status: row.status?.toUpperCase() ?? 'DRAFT',
        certificateId: row.certificateId || undefined,
        finalExamId: row.finalExamId || undefined,
      })),
    };

    return this.coursesService.bulkCreate(orgId, req.user.id, dto);
  }

  // 📌 Download CSV template
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CREATE')
  @Get('bulk/template')
  async downloadTemplate(@Res() res: Response) {
    const header =
      'title,description,thumbnail,level,duration,price,status,certificateId,finalExamId\n' +
      '"Mathematics 101","Basic mathematics course","",BEGINNER,60,0,DRAFT,,\n';

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=course-template.csv');
    res.send(header);
  }

  // 📌 Download XLSX template
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CREATE')
  @Get('bulk/template/xlsx')
  async downloadTemplateXlsx(@Res() res: Response) {
    const worksheet = xlsx.utils.aoa_to_sheet([
      ['title', 'description', 'thumbnail', 'level', 'duration', 'price', 'status', 'certificateId', 'finalExamId'],
      ['Mathematics 101', 'Basic mathematics course', '', 'BEGINNER', 60, 0, 'DRAFT', '', ''],
    ]);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Template');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename=course-template.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  }

  // 📌 Get course
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_READ')
  @Get(':courseId')
  async getOne(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.coursesService.getOne(orgId, courseId);
  }

  // 📌 Update course
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_UPDATE')
  @Patch(':courseId')
  async update(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Body() dto: UpdateCourseDto,
    @Req() req: any,
  ) {
    return this.coursesService.update(orgId, courseId, req.user.id, dto);
  }

  // 📌 Delete course
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_DELETE')
  @Delete(':courseId')
  async remove(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    return this.coursesService.remove(orgId, courseId, req.user.id);
  }

  // 📌 Publish course
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_PUBLISH')
  @Post(':courseId/publish')
  async publish(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    return this.coursesService.publishCourse(orgId, courseId, req.user.id);
  }

  // 📌 Get course stats
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_VIEW_STATS')
  @Get('stats/overview')
  async getStats(@Param('orgId') orgId: string) {
    return this.coursesService.getCourseStats(orgId);
  }

  // 📌 Export CSV
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_VIEW')
  @Get('export/csv')
  async exportCsv(
    @Param('orgId') orgId: string,
    @Query() query: QueryCoursesDto,
    @Res() res: Response,
  ) {
    const courses = await this.coursesService.list(orgId, query);

    // Based on your Course model, it has: title, description, level, duration, price, status
    const header = 'title,description,level,duration,price,status,enrollments,modules,instructors\n';
    const rows = courses.items
      .map(
        (c) =>
          `"${c.title}","${c.description || ''}","${c.level || ''}",${c.duration || ''},${c.price || 0},"${c.status}",${c._count?.enrollments || 0},${c._count?.modules || 0},${c.instructors?.length || 0}`,
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=courses-${orgId}.csv`);
    res.send(header + rows);
  }

  // 📌 Export XLSX
  // 📌 Export XLSX
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_VIEW')
  @Get('export/xlsx')
  async exportXlsx(
    @Param('orgId') orgId: string,
    @Query() query: QueryCoursesDto,
    @Res() res: Response,
  ) {
    const courses = await this.coursesService.list(orgId, query);

    // Prepare data for Excel - only include fields that exist
    const excelData = courses.items.map(course => ({
      title: course.title,
      description: course.description || '',
      level: course.level || '',
      duration: course.duration || 0,
      price: course.price || 0,
      status: course.status,
      enrollments: course._count?.enrollments || 0,
      modules: course._count?.modules || 0,
      instructors: course.instructors?.length || 0,
      createdAt: course.createdAt,
    }));

    const worksheet = xlsx.utils.json_to_sheet(excelData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Courses');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', `attachment; filename=courses-${orgId}.xlsx`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  }
}

// Optional: Public endpoints (if needed)
@Controller('courses')
@UseGuards(JwtAuthGuard)
export class PublicCoursesController {
  constructor(private coursesService: CoursesService) { }

  @Get(':courseId')
  async getPublicCourse(@Param('courseId') courseId: string) {
    return this.coursesService.getPublicCourse(courseId);
  }

  @Get()
  async getPublicCourses() {
    return this.coursesService.getPublicCourses();
  }
}