import { Controller, Post, Param, UseGuards, Req, Get } from '@nestjs/common';
import { ResultsService } from './results.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId')
export class ResultsController {
  constructor(private svc: ResultsService) {}

  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_COMPLETE')
  @Post('attempts/:attemptId/complete')
  complete(@Param('orgId') orgId: string, @Param('examId') examId: string, @Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.completeAttempt(orgId, examId, attemptId, req.user.id, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('RESULT_READ')
  @Get('results/:resultId')
  getResult(@Param('orgId') orgId: string, @Param('examId') examId: string, @Param('resultId') resultId: string) {
    return this.svc.getResult(orgId, examId, resultId);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('RESULT_READ')
  @Get('results')
  list(@Param('orgId') orgId: string, @Param('examId') examId: string) {
    return this.svc.listExamResults(orgId, examId);
  }
  
}




@Controller('exams/:examId')
@UseGuards(JwtAuthGuard)
export class PublicResultsController {
  constructor(private svc: ResultsService) {}

  @Post('attempts/:attemptId/complete')
  complete(@Param('examId') examId: string, @Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.completePublicAttempt(examId, attemptId, req.user.id, req);
  }

  @Get('results/:resultId')
  getResult(@Param('examId') examId: string, @Param('resultId') resultId: string) {
    return this.svc.getPublicResult(examId, resultId);
  }

  @Get('results')
  list(@Param('examId') examId: string) {
    return this.svc.listPublicExamResults(examId);
  }
}



@Controller('me/results')
@UseGuards(JwtAuthGuard)
export class MyResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  /**
   * @route GET /me/results
   * Returns all exam results for the logged-in user
   */
  @Get()
  async getAll(@Req() req) {
    const userId = req.user.id;
    return this.resultsService.getUserResults(userId);
  }

  /**
   * @route GET /me/results/summary
   * Returns overall progress and analytics for the logged-in user
   */
  @Get('summary')
  async getSummary(@Req() req) {
    const userId = req.user.id;
    return this.resultsService.getUserResultsSummary(userId);
  }
}

@Controller('orgs/:orgId/results')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class OrgResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  /**
   * @route GET /orgs/:orgId/results/summary
   * Returns org-wide analytics (average scores, top performers, etc.)
   */
  @Get('summary')
  @Permissions('RESULT_READ')
  async getOrgSummary(@Param('orgId') orgId: string) {
    return this.resultsService.getOrgResultsSummary(orgId);
  }
}
