import { Controller, Post, Param, UseGuards, Req, Body, Get, Query } from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { StartAttemptDto } from './dto/start-attempt.dto';
import { ResultsService } from '../results/results.service';



// For organization-specific exams (private exams)
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId/attempts')
export class AttemptsController {
  constructor(private svc: AttemptsService) { }

  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_CREATE')
  @Post()
  start(@Param('orgId') orgId: string, @Param('examId') examId: string, @Body() dto: StartAttemptDto, @Req() req: any) {
    return this.svc.startAttempt(examId, req.user.id, orgId, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get()
  list(@Param('orgId') orgId: string, @Param('examId') examId: string, @Req() req: any, @Query('admin') admin?: string) {
    const asAdmin = admin === 'true';
    return this.svc.listExamAttempts(examId, req.user.id, orgId, asAdmin);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get(':attemptId')
  getOne(@Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttempt(attemptId, req.user.id);
  }
}

// For public exams (no org required)
@Controller('exams/:examId/attempts')
@UseGuards(JwtAuthGuard)
export class PublicAttemptsController {
  constructor(private svc: AttemptsService) { }

  @Post()
  async start(@Param('examId') examId: string, @Req() req: any) {
    return this.svc.startAttempt(examId, req.user.id, undefined, undefined, req);
  }

  @Get()
  async list(@Param('examId') examId: string, @Req() req: any) {
    return this.svc.listExamAttempts(examId, req.user.id);
  }

  @Get(':attemptId')
  async getOne(@Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttempt(attemptId, req.user.id);
  }

  // ✅ ADD: Complete attempt for public exams
  // @Post(':attemptId/complete')
  // async completeAttempt(
  //   @Param('examId') examId: string,
  //   @Param('attemptId') attemptId: string,
  //   @Req() req: any
  // ) {
  //   return this.svc.completePublicAttempt(attemptId, req.user.id, examId);
  // }
}

