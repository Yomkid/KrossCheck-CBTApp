import { Controller, UseGuards, Post, Param, Body, Req, Delete, Patch, Get, BadRequestException } from '@nestjs/common';
import { ExamQuestionsService } from './exam-questions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AttachQuestionDto } from './dto/attach-question.dto';
import { UpdateExamQuestionDto } from './dto/update-exam-question.dto';
import { BulkAttachQuestionsDto } from './dto/bulk-attach-questions.dto';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId/questions')
export class ExamQuestionsController {
  constructor(private svc: ExamQuestionsService) {}

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_READ')
  @Get()
  list(@Param('examId') examId: string) {
    return this.svc.list(examId);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_UPDATE')
  @Post()
  attach(@Param('examId') examId: string, @Body() dto: AttachQuestionDto, @Req() req: any) {
    if (!dto.questionId) throw new Error('questionId is required in body');
    return this.svc.attach(examId, dto.questionId, req.user.id, { order: dto.order, points: dto.points }, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_UPDATE')
  @Patch(':examQuestionId')
  update(@Param('examId') examId: string, @Param('examQuestionId') eqId: string, @Body() dto: UpdateExamQuestionDto, @Req() req: any) {
    return this.svc.update(examId, eqId, req.user.id, { order: dto.order, points: dto.points }, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_UPDATE')
  @Delete(':examQuestionId')
  remove(@Param('examId') examId: string, @Param('examQuestionId') eqId: string, @Req() req: any) {
    return this.svc.remove(examId, eqId, req.user.id, req);
  }


  @UseGuards(PermissionsGuard)
  @Permissions('EXAM_UPDATE')
  @Post('bulk')
  attachBulk(@Param('examId') examId: string, @Body() dto: BulkAttachQuestionsDto, @Req() req: any) {
    if (!dto.questions || dto.questions.length === 0) {
      throw new BadRequestException('At least one question is required');
    }

    // Validate each question has questionId
    const invalidQuestions = dto.questions.filter(q => !q.questionId);
    if (invalidQuestions.length > 0) {
      throw new BadRequestException('questionId is required for all questions');
    }

    return this.svc.attachBulk(examId, dto.questions, req.user.id, req);
  }
}
