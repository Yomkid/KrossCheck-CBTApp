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
  UseGuards,
} from '@nestjs/common';
import { ExamsService } from './exams.service';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { QueryExamsDto } from './dto/query-exams.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams')
export class ExamsController {
  constructor(private readonly exams: ExamsService) {}

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_READ')
  @Get()
  async list(
    @Param('orgId') orgId: string,
    @Query() query: QueryExamsDto,
  ) {
    return this.exams.list(orgId, query);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_CREATE')
  @Post()
  async create(
    @Param('orgId') orgId: string,
    @Body() dto: CreateExamDto,
    @Req() req: any,
  ) {
    return this.exams.create(orgId, req.user.id, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_READ')
  @Get(':examId')
  async getOne(
    @Param('orgId') orgId: string,
    @Param('examId') examId: string,
  ) {
    return this.exams.getOne(orgId, examId);
  }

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

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_DELETE')
  @Delete(':examId')
  async remove(
    @Param('orgId') orgId: string,
    @Param('examId') examId: string,
    @Req() req: any,
  ) {
    return this.exams.remove(orgId, examId, req.user.id, req);
  }
}
