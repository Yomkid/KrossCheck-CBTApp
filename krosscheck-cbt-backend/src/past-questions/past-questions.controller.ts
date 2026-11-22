import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import {
  AdminQueryPastQuestionsDto,
  CreatePastQuestionDto,
  QueryPastQuestionsDto,
  ReportPastQuestionDto,
  ReviewPastQuestionDto,
} from './dto/past-question.dto';
import { PastQuestionsService } from './past-questions.service';

@Controller('past-questions')
export class PastQuestionsController {
  constructor(private readonly service: PastQuestionsService) {}

  @Get()
  list(@Query() query: QueryPastQuestionsDto) {
    return this.service.listPublished(query);
  }

  @Get('filters')
  filters() {
    return this.service.getFilters();
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  mine(@Req() req: Request, @Query() query: AdminQueryPastQuestionsDto) {
    return this.service.listMine(req['user'].id, query);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 15 * 1024 * 1024 },
      fileFilter: (_req, file, callback) => {
        const isPdf =
          file.mimetype === 'application/pdf' ||
          file.originalname.toLowerCase().endsWith('.pdf');
        callback(
          isPdf ? null : new BadRequestException('Only PDF files are allowed'),
          isPdf,
        );
      },
    }),
  )
  submit(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreatePastQuestionDto,
    @Req() req: Request,
  ) {
    if (!file) throw new BadRequestException('A PDF file is required');
    return this.service.submit(req['user'].id, dto, file, req);
  }

  @Post(':id/request-solution')
  @UseGuards(JwtAuthGuard)
  requestSolution(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.service.requestSolution(id, req['user'].id);
  }

  @Post(':id/report')
  @UseGuards(JwtAuthGuard)
  report(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReportPastQuestionDto,
    @Req() req: Request,
  ) {
    return this.service.report(id, req['user'].id, dto);
  }

  @Get(':id/download')
  @UseGuards(JwtAuthGuard)
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const download = await this.service.registerDownload(id, req['user'].id);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${download.filename.replace(/"/g, '')}"`,
    );
    return res.redirect(download.url);
  }

  @Get(':slug')
  detail(@Param('slug') slug: string) {
    return this.service.getPublished(slug);
  }
}

@Controller('admin/past-questions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PastQuestionsAdminController {
  constructor(private readonly service: PastQuestionsService) {}

  @Get()
  @Permissions('PAST_QUESTIONS_REVIEW')
  list(@Query() query: AdminQueryPastQuestionsDto) {
    return this.service.listForReview(query);
  }

  @Get('stats')
  @Permissions('PAST_QUESTIONS_REVIEW')
  stats() {
    return this.service.getAdminStats();
  }

  @Patch(':id/review')
  @Permissions('PAST_QUESTIONS_REVIEW')
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewPastQuestionDto,
    @Req() req: Request,
  ) {
    return this.service.review(id, req['user'].id, dto);
  }
}
