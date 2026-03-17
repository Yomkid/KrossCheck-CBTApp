import { Controller, Post, Param, UseGuards, Req, Body, Get, Query } from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { StartAttemptDto } from './dto/start-attempt.dto';

// ─────────────────────────────────────────────────────────────────────────────
// Org-scoped attempts (private exams)
// ─────────────────────────────────────────────────────────────────────────────

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId/attempts')
export class AttemptsController {
  constructor(private svc: AttemptsService) { }

  /**
   * POST /orgs/:orgId/exams/:examId/attempts
   * Start a new attempt. Returns attempt + randomised/limited question set.
   */
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_CREATE')
  @Post()
  start(
    @Param('orgId')  orgId:  string,
    @Param('examId') examId: string,
    @Body() dto: StartAttemptDto,
    @Req() req: any
  ) {
    return this.svc.startAttempt(examId, req.user.id, orgId, dto, req);
  }

  /**
   * GET /orgs/:orgId/exams/:examId/attempts
   * List attempts for this exam.
   */
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get()
  list(
    @Param('orgId')  orgId:  string,
    @Param('examId') examId: string,
    @Req() req: any,
    @Query('admin') admin?: string
  ) {
    return this.svc.listExamAttempts(examId, req.user.id, orgId, admin === 'true');
  }

  /**
   * GET /orgs/:orgId/exams/:examId/attempts/:attemptId
   * Get a single attempt.
   */
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get(':attemptId')
  getOne(@Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttempt(attemptId, req.user.id);
  }

  /**
   * GET /orgs/:orgId/exams/:examId/attempts/:attemptId/questions
   * Reload the assigned questions for an in-progress attempt.
   * Use this when the user refreshes the exam page mid-sitting.
   * Returns the same randomised set that was assigned at attempt start.
   * Correct answers are NEVER included.
   */
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get(':attemptId/questions')
  getQuestions(@Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttemptQuestions(attemptId, req.user.id);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Public exam attempts (no org context)
// ─────────────────────────────────────────────────────────────────────────────

@Controller('exams/:examId/attempts')
@UseGuards(JwtAuthGuard)
export class PublicAttemptsController {
  constructor(private svc: AttemptsService) { }

  /**
   * POST /exams/:examId/attempts
   * Start a new attempt on a public exam.
   * Returns attempt + randomised/limited question set.
   */
  @Post()
  start(@Param('examId') examId: string, @Req() req: any) {
    return this.svc.startAttempt(examId, req.user.id, undefined, undefined, req);
  }

  /**
   * GET /exams/:examId/attempts
   * List the user's attempts on this public exam.
   */
  @Get()
  list(@Param('examId') examId: string, @Req() req: any) {
    return this.svc.listExamAttempts(examId, req.user.id);
  }

  /**
   * GET /exams/:examId/attempts/:attemptId
   * Get a single attempt.
   */
  @Get(':attemptId')
  getOne(@Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttempt(attemptId, req.user.id);
  }

  /**
   * GET /exams/:examId/attempts/:attemptId/questions
   * Reload assigned questions for an in-progress attempt (e.g. page refresh).
   * Returns the same randomised set as at start. No correct answers.
   */
  @Get(':attemptId/questions')
  getQuestions(@Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttemptQuestions(attemptId, req.user.id);
  }
}