import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ExamsService } from './exams.service';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { QueryExamsDto } from './dto/query-exams.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { BulkCreateExamDto } from './dto/bulk-create-exam.dto';
import * as xlsx from 'xlsx';
import * as csv from 'csv-parse/sync';
import { Multer } from 'multer';
import { buildExamWhere } from 'src/utils/exam-filters';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams')
export class ExamsController {
  prisma: any;
  constructor(private readonly exams: ExamsService) { }

  // 📌 List exams
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_READ')
  @Get()
  async list(@Param('orgId') orgId: string, @Query() query: QueryExamsDto) {
    return this.exams.list(orgId, query);
  }

  // 📌 Create exam
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_CREATE')
  @Post()
  async create(@Param('orgId') orgId: string, @Body() dto: CreateExamDto, @Req() req: any) {
    return this.exams.create(orgId, req.user.id, dto, req);
  }

  // 📌 Bulk upload JSON
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_CREATE')
  @Post('bulk')
  async bulkUploadJson(@Param('orgId') orgId: string, @Body() dto: BulkCreateExamDto, @Req() req: any) {
    return this.exams.bulkCreate(orgId, req.user.id, dto, req);
  }

  // 📌 Bulk upload via CSV/Excel
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_CREATE')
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

    const dto: BulkCreateExamDto = {
      exams: rows.map((row) => ({
        title: row.title,
        description: row.description,
        duration: row.duration ? Number(row.duration) : undefined,
        passingScore: row.passingScore ? Number(row.passingScore) : undefined,
        maxAttempts: row.maxAttempts ? Number(row.maxAttempts) : undefined,
        status: row.status?.toUpperCase() ?? 'DRAFT',
      })),
    };

    return this.exams.bulkCreate(orgId, req.user.id, dto, req);
  }

  // 📌 Download CSV template
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_CREATE')
  @Get('bulk/template')
  async downloadTemplate(@Res() res: Response) {
    const header =
      'title,description,duration,passingScore,maxAttempts,status\n' +
      '"Math Test","Basic algebra and geometry",60,50,3,DRAFT\n';

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=exam-template.csv');
    res.send(header);
  }

  // 📌 Download XLSX template
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_CREATE')
  @Get('bulk/template/xlsx')
  async downloadTemplateXlsx(@Res() res: Response) {
    const worksheet = xlsx.utils.aoa_to_sheet([
      ['title', 'description', 'duration', 'passingScore', 'maxAttempts', 'status'],
      ['Math Test', 'Basic algebra and geometry', 60, 50, 3, 'DRAFT'],
    ]);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Template');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename=exam-template.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  }

  // 📌 Get exam
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_READ')
  @Get(':examId')
  async getOne(@Param('orgId') orgId: string, @Param('examId') examId: string) {
    return this.exams.getOne(orgId, examId);
  }

  // 📌 Update exam
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_UPDATE')
  @Patch(':examId')
  async update(
    @Param('orgId') orgId: string,
    @Param('examId') examId: string,
    @Body() dto: UpdateExamDto,
    @Req() req: any,
  ) {
    return this.exams.update(orgId, examId, req.user.id, dto, req);
  }

  // 📌 Delete exam
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_DELETE')
  @Delete(':examId')
  async remove(@Param('orgId') orgId: string, @Param('examId') examId: string, @Req() req: any) {
    return this.exams.remove(orgId, examId, req.user.id, req);
  }



  @Get('export/csv')
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_VIEW')
  async exportCsv(
    @Param('orgId') orgId: string,
    @Query() query: any,
    @Res() res: Response,
  ) {
    const exams = await this.exams.list(orgId, query); // use the service

    const header = 'title,description,duration,passingScore,maxAttempts,status\n';
    const rows = exams.items
      .map(
        (e) =>
          `${e.title},${e.description},${e.duration},${e.passingScore},${e.maxAttempts},${e.status}`,
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=exams-export.csv');
    res.send(header + rows);
  }

  @Get('export/xlsx')
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_VIEW')
  async exportXlsx(
    @Param('orgId') orgId: string,
    @Query() query: any,
    @Res() res: Response,
  ) {
    const exams = await this.exams.list(orgId, query); // use the service

    const worksheet = xlsx.utils.json_to_sheet(exams.items);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Exams');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Disposition',
      'attachment; filename=exams-export.xlsx',
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.send(buffer);
  }


  // In ExamsController (org-scoped, already has JwtAuthGuard + OrgContextGuard)
  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_UPDATE')
  @Patch(':examId/visibility')
  async toggleVisibility(
    @Param('orgId') orgId: string,
    @Param('examId') examId: string,
    @Body() dto: { isPublic: boolean },
    @Req() req: any,
  ) {
    return this.exams.toggleVisibility(orgId, examId, req.user.id, dto.isPublic, req);
  }


}


@Controller('exams')
@UseGuards(JwtAuthGuard)
export class PublicExamsController {
  constructor(private examsService: ExamsService) { }

  @Get(':examId')
  async getPublicExam(@Param('examId') examId: string) {
    return this.examsService.getPublicExam(examId);
  }

  @Get()
  async getPublicExams() {
    return this.examsService.getPublicExams();
  }




}
