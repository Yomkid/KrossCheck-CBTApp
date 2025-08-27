import { Controller, Get, Post, Body, Param, Patch, Delete, Req, Query, UseGuards } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QueryQuestionsDto } from './dto/query-questions.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/questions')
export class QuestionsController {
  constructor(private readonly svc: QuestionsService) {}

  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_READ')
  @Get()
  list(@Param('orgId') orgId: string, @Query() q: QueryQuestionsDto) {
    return this.svc.list(orgId, q);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_CREATE')
  @Post()
  create(@Param('orgId') orgId: string, @Body() dto: CreateQuestionDto, @Req() req: any) {
    return this.svc.create(orgId, req.user.id, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_READ')
  @Get(':questionId')
  getOne(@Param('orgId') orgId: string, @Param('questionId') id: string) {
    return this.svc.getOne(orgId, id);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_UPDATE')
  @Patch(':questionId')
  update(@Param('orgId') orgId: string, @Param('questionId') id: string, @Body() dto: UpdateQuestionDto, @Req() req: any) {
    return this.svc.update(orgId, id, req.user.id, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('QUESTION_DELETE')
  @Delete(':questionId')
  remove(@Param('orgId') orgId: string, @Param('questionId') id: string, @Req() req: any) {
    return this.svc.remove(orgId, id, req.user.id, req);
  }
}
