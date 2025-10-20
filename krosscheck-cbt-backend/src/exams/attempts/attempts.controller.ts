import { Controller, Post, Param, UseGuards, Req, Body, Get, Query } from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { StartAttemptDto } from './dto/start-attempt.dto';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId/attempts')
export class AttemptsController {
  constructor(private svc: AttemptsService) { }

  // Start an attempt (student)
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_CREATE')
  @Post()
  start(@Param('orgId') orgId: string, @Param('examId') examId: string, @Body() dto: StartAttemptDto, @Req() req: any) {
    return this.svc.startAttempt(orgId, examId, req.user.id, dto, req);
  }

  // List attempts for this exam (student sees own attempts)
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get()
  list(@Param('orgId') orgId: string, @Param('examId') examId: string, @Req() req: any, @Query('admin') admin?: string) {
    const asAdmin = admin === 'true';
    return this.svc.listExamAttempts(orgId, examId, req.user.id, asAdmin);
  }

  // Get attempt
  @UseGuards(PermissionsGuard)
  @Permissions('ATTEMPT_READ')
  @Get(':attemptId')
  getOne(@Param('orgId') orgId: string, @Param('examId') examId: string, @Param('attemptId') attemptId: string, @Req() req: any) {
    return this.svc.getAttempt(orgId, attemptId, req.user.id);
  }
}

@Controller('exams/:examId/attempts')
@UseGuards(JwtAuthGuard) // Only login required, no org
export class PublicAttemptsController {
  constructor(private svc: AttemptsService) { }

  @Post()
  async start(@Param('examId') examId: string, @Req() req: any) {
    return this.svc.startPublicAttempt(examId, req.user.id, req);
  }

  @Get()
  async list(@Param('examId') examId: string, @Req() req: any) {
    return this.svc.listExamAttempts(null, examId, req.user.id);
  }
}

