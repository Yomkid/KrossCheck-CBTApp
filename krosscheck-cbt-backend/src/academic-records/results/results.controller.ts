import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { ResultsService } from './results.service';
import { QueryResultsDto } from './dto/query-results.dto';
import { UpdateResultRemarkDto } from './dto/update-result-remark.dto';
import { PublishSummaryDto } from './dto/publish-summary.dto';

@ApiTags('Academic Results')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/results')
export class ResultsController {
    constructor(private readonly results: ResultsService) { }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get()
    @ApiOperation({ summary: 'List computed results' })
    async list(@Param('orgId') orgId: string, @Query() query: QueryResultsDto) {
        return this.results.list(orgId, query);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get('student/:studentId/term/:termId')
    @ApiOperation({ summary: 'Get full report card for a student in a term' })
    async getStudentReport(
        @Param('orgId') orgId: string,
        @Param('studentId') studentId: string,
        @Param('termId') termId: string,
    ) {
        return this.results.getStudentReport(orgId, studentId, termId);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('compute')
    @ApiOperation({ summary: 'Compute/recompute results for a class-subject-term from raw scores' })
    async compute(
        @Param('orgId') orgId: string,
        @Body() dto: { classSubjectId: string; termId: string },
        @Req() req: any,
    ) {
        return this.results.compute(orgId, dto.classSubjectId, dto.termId, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('compute-class')
    @ApiOperation({ summary: 'Compute results for all subjects in a class for a term' })
    async computeClass(
        @Param('orgId') orgId: string,
        @Body() dto: { classId: string; termId: string },
        @Req() req: any,
    ) {
        return this.results.computeClass(orgId, dto.classId, dto.termId, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':resultId/remark')
    @ApiOperation({ summary: 'Add or update teacher remark on a result' })
    async updateRemark(
        @Param('orgId') orgId: string,
        @Param('resultId') resultId: string,
        @Body() dto: UpdateResultRemarkDto,
        @Req() req: any,
    ) {
        return this.results.updateRemark(orgId, resultId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('summaries/generate')
    @ApiOperation({ summary: 'Generate ResultSummary records (report card totals) for all students in a class-term' })
    async generateSummaries(
        @Param('orgId') orgId: string,
        @Body() dto: { classId: string; termId: string },
        @Req() req: any,
    ) {
        return this.results.generateSummaries(orgId, dto.classId, dto.termId, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch('summaries/:summaryId/remarks')
    @ApiOperation({ summary: 'Add teacher and principal remarks to a result summary' })
    async updateSummaryRemarks(
        @Param('orgId') orgId: string,
        @Param('summaryId') summaryId: string,
        @Body() dto: { teacherRemark?: string; principalRemark?: string },
        @Req() req: any,
    ) {
        return this.results.updateSummaryRemarks(orgId, summaryId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('summaries/publish')
    @ApiOperation({ summary: 'Publish report cards for an entire class-term' })
    async publishSummaries(
        @Param('orgId') orgId: string,
        @Body() dto: PublishSummaryDto,
        @Req() req: any,
    ) {
        return this.results.publishSummaries(orgId, dto, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get('summaries/student/:studentId/term/:termId')
    @ApiOperation({ summary: 'Get the published result summary (report card header) for a student' })
    async getStudentSummary(
        @Param('orgId') orgId: string,
        @Param('studentId') studentId: string,
        @Param('termId') termId: string,
    ) {
        return this.results.getStudentSummary(orgId, studentId, termId);
    }
}