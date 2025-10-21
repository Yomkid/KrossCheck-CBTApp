import { Controller, Post, Param, Body, Req, UseGuards, Get } from '@nestjs/common';
import { AnswersService } from './answers.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { SubmitAnswerDto } from './dto/submit-answer.dto';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId/attempts/:attemptId/answers')
export class AnswersController {
  constructor(private svc: AnswersService) { }

  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_SUBMIT')
  @Post()
  submit(@Param('orgId') orgId: string, @Param('examId') examId: string, @Param('attemptId') attemptId: string, @Body() dto: SubmitAnswerDto, @Req() req: any) {
    return this.svc.submitAnswer(orgId, examId, attemptId, req.user.id, dto.questionId, dto.response, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get()
  list(@Param('attemptId') attemptId: string) {
    return this.svc.listAttemptAnswers(attemptId);
  }
}



@Controller('exams/:examId/attempts/:attemptId/answers')
@UseGuards(JwtAuthGuard)
export class PublicAnswersController {
  constructor(private answersService: AnswersService) { }

  @Get()
  async listAttemptAnswers(
    @Param('examId') examId: string,
    @Param('attemptId') attemptId: string,
    @Req() req: any,
  ) {
    return this.answersService.listPublicAttemptAnswers(attemptId, req.user.id);
  }

  @Post()
  async submitAnswer(
    @Param('examId') examId: string,
    @Param('attemptId') attemptId: string,
    @Body() dto: any,
    @Req() req: any,
  ) {
    return this.answersService.submitPublicAnswer(
      attemptId,
      req.user.id,
      dto.questionId,
      dto.response,
      req
    );
  }
}