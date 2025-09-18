import {
  Controller, Get, Post, Body, Param, Patch, Delete, Req, Query,
  UseGuards, UploadedFile, UseInterceptors, Res, BadRequestException
} from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QueryQuestionsDto } from './dto/query-questions.dto';
import { BulkCreateQuestionsDto } from './dto/bulk-create-questions.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  normalizeOptions,
  normalizeAnswer,
  normalizeMedia,
  normalizeType,
  normalizeDifficulty,
  normalizeQuestionDto,
} from './utils/question-normalizers';
import { ValidationPipe } from '@nestjs/common';


import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import * as xlsx from 'xlsx';
import * as csv from 'csv-parse/sync';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/questions')
export class QuestionsController {
  constructor(private readonly svc: QuestionsService) { }

  // 📌 List questions
  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_READ')
  @Get()
  list(
    @Param('orgId') orgId: string,
    @Query(new ValidationPipe({ transform: true })) q: QueryQuestionsDto,
  ) {
    return this.svc.list(orgId, q);
  }

  // 📌 Create one question
  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_CREATE')
  @Post()
  create(@Param('orgId') orgId: string, @Body() dto: CreateQuestionDto, @Req() req: any) {
    return this.svc.create(orgId, req.user.id, dto, req);
  }

  // 📌 Get one
  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_READ')
  @Get(':questionId')
  getOne(@Param('orgId') orgId: string, @Param('questionId') id: string) {
    return this.svc.getOne(orgId, id);
  }

  // 📌 Update
  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_UPDATE')
  @Patch(':questionId')
  update(@Param('orgId') orgId: string, @Param('questionId') id: string, @Body() dto: UpdateQuestionDto, @Req() req: any) {
    return this.svc.update(orgId, id, req.user.id, dto, req);
  }

  // 📌 Delete
  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_DELETE')
  @Delete(':questionId')
  remove(@Param('orgId') orgId: string, @Param('questionId') id: string, @Req() req: any) {
    return this.svc.remove(orgId, id, req.user.id, req);
  }

  // 📌 Bulk upload JSON
  @Post('bulk')
  async bulkUploadJson(
    @Param('orgId') orgId: string,
    @Body() dto: BulkCreateQuestionsDto,
    @Req() req: any
  ) {
    // 👇 map CreateQuestionDto[] to whatever your service expects
    return this.svc.bulkUpload(orgId, req.user.id, dto.questions, true);
  }

  // 📌 Bulk upload via file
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
      rows = csv.parse(file.buffer.toString(), { columns: true, skip_empty_lines: true });
    } else if (file.originalname.endsWith('.xlsx') || file.originalname.endsWith('.xls')) {
      const workbook = xlsx.read(file.buffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rows = xlsx.utils.sheet_to_json(sheet);
    } else {
      throw new BadRequestException('Unsupported file type');
    }

    const questions: CreateQuestionDto[] = rows.map((row) => ({
      text: row.QuestionText,
      type: row.Type || 'MULTIPLE_CHOICE',
      options: normalizeOptions(row),
      answer: row.CorrectAnswer?.split(',').map((a: string) => a.trim()) ?? [],
      explanation: row.Explanation,
      difficulty: row.Difficulty,
      tags: row.Tags ? row.Tags.split(',').map((t: string) => t.trim()) : [],
      media: row.QuestionMedia ? { type: 'image', url: row.QuestionMedia } : undefined,
    }));

    return this.svc.bulkUpload(orgId, req.user.id, questions, true);
  }

  // 📌 Download CSV template
  @Get('bulk/template')
  async downloadTemplate(@Res() res: Response) {
    const header =
      'QuestionText,QuestionImage,Type,OptionA,OptionAImage,OptionB,OptionBImage,OptionC,OptionCImage,OptionD,OptionDImage,CorrectAnswer,Explanation,Difficulty,Tags\n' +
      '"What is 2+2?","/files/123.png","MULTIPLE_CHOICE","4","/files/opt1.png","3","","5","","6","","A","Basic math","EASY","math,arithmetic"\n';

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=questions-template.csv');
    res.send(header);
  }

  // 📌 Download XLSX template
  @Get('bulk/template/xlsx')
  async downloadTemplateXlsx(@Res() res: Response) {
    const worksheet = xlsx.utils.aoa_to_sheet([
      [
        'QuestionText',
        'QuestionImage',
        'Type',
        'OptionA', 'OptionAImage',
        'OptionB', 'OptionBImage',
        'OptionC', 'OptionCImage',
        'OptionD', 'OptionDImage',
        'CorrectAnswer', 'Explanation', 'Difficulty', 'Tags',
      ],
      [
        'What is 2+2?', '/files/123.png', 'MULTIPLE_CHOICE',
        '4', '/files/opt1.png',
        '3', '',
        '5', '',
        '6', '',
        'A', 'Basic math', 'EASY', 'math,arithmetic',
      ],
    ]);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Template');
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename=questions-template.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  }


  // 📌 Export CSV
  @Get('bulk/export/csv')
  async exportCsv(@Param('orgId') orgId: string, @Res() res: Response) {
    const { items: questions } = await this.svc.list(orgId, { take: 10000, skip: 0 });

    // Collect max option count
    const maxOptions = Math.max(...questions.map((q: any) => (q.options?.length || 0)));

    const headers = [
      'QuestionText', 'QuestionMedia', 'Type',
      ...Array.from({ length: maxOptions }, (_, i) => `Option${String.fromCharCode(65 + i)}`),
      ...Array.from({ length: maxOptions }, (_, i) => `Option${String.fromCharCode(65 + i)}Media`),
      'CorrectAnswer', 'Explanation', 'Difficulty', 'Tags',
    ];

    const rows = questions.map((q: any) => {
      const row: any = {
        QuestionText: q.text,
        QuestionMedia: q.media?.url || '',
        Type: q.type,
        CorrectAnswer: Array.isArray(q.answer) ? q.answer.join(',') : q.answer,
        Explanation: q.explanation || '',
        Difficulty: q.difficulty || '',
        Tags: q.tags?.join(',') || '',
      };

      q.options?.forEach((opt: any) => {
        row[`Option${opt.key}`] = opt.text;
        row[`Option${opt.key}Media`] = opt.media?.url || '';
      });

      return row;
    });

    const csvString = [
      headers.join(','),
      ...rows.map(r =>
        headers.map(h => `"${(r[h] || '').toString().replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=questions-export.csv');
    res.send(csvString);
  }


  // 📌 Export XLSX
  @Get('bulk/export/xlsx')
  async exportXlsx(@Param('orgId') orgId: string, @Res() res: Response) {
    const { items: questions } = await this.svc.list(orgId, { take: 10000, skip: 0 });

    const maxOptions = Math.max(...questions.map((q: any) => (q.options?.length || 0)));

    const headers = [
      'QuestionText', 'QuestionMedia', 'Type',
      ...Array.from({ length: maxOptions }, (_, i) => `Option${String.fromCharCode(65 + i)}`),
      ...Array.from({ length: maxOptions }, (_, i) => `Option${String.fromCharCode(65 + i)}Media`),
      'CorrectAnswer', 'Explanation', 'Difficulty', 'Tags',
    ];

    const rows = questions.map((q: any) => {
      const row: any = {
        QuestionText: q.text,
        QuestionMedia: q.media?.url || '',
        Type: q.type,
        CorrectAnswer: Array.isArray(q.answer) ? q.answer.join(',') : q.answer,
        Explanation: q.explanation || '',
        Difficulty: q.difficulty || '',
        Tags: q.tags?.join(',') || '',
      };

      q.options?.forEach((opt: any) => {
        row[`Option${opt.key}`] = opt.text;
        row[`Option${opt.key}Media`] = opt.media?.url || '';
      });

      return row;
    });

    const worksheet = xlsx.utils.json_to_sheet(rows, { header: headers });
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Questions');
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename=questions-export.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  }


  // -------------------------------
  // Bulk Upload via ZIP
  // -------------------------------
  @Post('bulk/zip')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadZip(
    @Param('orgId') orgId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
    @Query('updateDuplicates') updateDuplicates = false
  ) {
    if (!file) throw new BadRequestException('No ZIP file uploaded');

    return this.svc.bulkUploadZip(orgId, req.user.id, file, true);
  }


}
