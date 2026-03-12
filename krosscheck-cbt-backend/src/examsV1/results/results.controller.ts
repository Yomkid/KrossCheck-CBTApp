import { Controller, Post, Param, UseGuards, Req, Get, Res, HttpCode } from '@nestjs/common';
import { Response } from 'express';
import { ResultsService } from './results.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

// ─────────────────────────────────────────────────────────────────────────────
// Org-scoped results (requires OrgContext + permissions)
// ─────────────────────────────────────────────────────────────────────────────

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/exams/:examId')
export class ResultsController {
    constructor(private svc: ResultsService) { }

    @UseGuards(PermissionsGuard)
    @Permissions('ATTEMPT_COMPLETE')
    @Post('attempts/:attemptId/complete')
    complete(
        @Param('orgId') orgId: string,
        @Param('examId') examId: string,
        @Param('attemptId') attemptId: string,
        @Req() req: any
    ) {
        return this.svc.completeAttempt(orgId, examId, attemptId, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('RESULT_READ')
    @Get('results/:resultId')
    getResult(
        @Param('orgId') orgId: string,
        @Param('examId') examId: string,
        @Param('resultId') resultId: string
    ) {
        return this.svc.getResult(orgId, examId, resultId);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('RESULT_READ')
    @Get('results/:resultId/pdf')
    async getResultPdf(
        @Param('orgId') orgId: string,
        @Param('examId') examId: string,
        @Param('resultId') resultId: string,
        @Res() res: Response
    ) {
        const buffer = await this.svc.generateResultPdfAdmin(orgId, examId, resultId);
        res.set({
            'Content-Type':        'application/pdf',
            'Content-Disposition': `attachment; filename="result-${resultId}.pdf"`,
            'Content-Length':      buffer.length,
        });
        res.end(buffer);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('RESULT_READ')
    @Get('results')
    list(@Param('orgId') orgId: string, @Param('examId') examId: string) {
        return this.svc.listExamResults(orgId, examId);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Public exam results (no org context, just JWT)
// ─────────────────────────────────────────────────────────────────────────────

@Controller('exams/:examId')
@UseGuards(JwtAuthGuard)
export class PublicResultsController {
    constructor(private svc: ResultsService) { }

    @Post('attempts/:attemptId/complete')
    complete(
        @Param('examId') examId: string,
        @Param('attemptId') attemptId: string,
        @Req() req: any
    ) {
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

// ─────────────────────────────────────────────────────────────────────────────
// My results (user-scoped, no org required)
// These are the endpoints the dashboard calls.
// ─────────────────────────────────────────────────────────────────────────────

@Controller('me/results')
@UseGuards(JwtAuthGuard)
export class MyResultsController {
    constructor(private readonly svc: ResultsService) { }

    /**
     * GET /me/results
     * All exam results for the logged-in user.
     */
    @Get()
    getAll(@Req() req: any) {
        return this.svc.getUserResults(req.user.id);
    }

    /**
     * GET /me/results/summary
     * Dashboard metrics panel: totalExams, passedExams, passRate, averageScore
     *
     * NOTE: Must be declared BEFORE :resultId to avoid route conflict.
     */
    @Get('summary')
    getSummary(@Req() req: any) {
        return this.svc.getUserResultsSummary(req.user.id);
    }

    /**
     * GET /me/results/recent?limit=5
     * Most recent N results — used by the RecentResultsList dashboard widget.
     * Returns: [ { id, examId, examTitle, score, percentage, passed, completedAt } ]
     *
     * NOTE: Must be declared BEFORE :resultId to avoid route conflict.
     */
    @Get('recent')
    getRecent(@Req() req: any) {
        return this.svc.getMyRecentResults(req.user.id, 5);
    }

    /**
     * GET /me/results/:resultId
     * Single result detail for the logged-in user.
     */
    @Get(':resultId')
    getOne(@Param('resultId') resultId: string, @Req() req: any) {
        // Re-use the raw DB fetch, then verify ownership
        return this.svc.getUserResultById(resultId, req.user.id);
    }

    /**
     * GET /me/results/:resultId/pdf
     * Download a PDF result report.
     * Portrait A4: platform logo, org logo/name, exam title, score doughnut, breakdown table.
     */
    @Get(':resultId/pdf')
    async getPdf(
        @Param('resultId') resultId: string,
        @Req() req: any,
        @Res() res: Response
    ) {
        const buffer = await this.svc.generateResultPdf(resultId, req.user.id);
        res.set({
            'Content-Type':        'application/pdf',
            'Content-Disposition': `attachment; filename="result-${resultId}.pdf"`,
            'Content-Length':      buffer.length,
        });
        res.end(buffer);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Org-wide analytics
// ─────────────────────────────────────────────────────────────────────────────

@Controller('orgs/:orgId/results')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class OrgResultsController {
    constructor(private readonly svc: ResultsService) { }

    /**
     * GET /orgs/:orgId/results/summary
     * Org-wide analytics: average scores, pass rates, top performers.
     */
    @Get('summary')
    @UseGuards(PermissionsGuard)
    @Permissions('RESULT_READ')
    getOrgSummary(@Param('orgId') orgId: string) {
        return this.svc.getOrgResultsSummary(orgId);
    }
}