import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { ScoresService } from './scores.service';
import { UpsertScoreDto } from './dto/upsert-score.dto';
import { BulkUpsertScoresDto } from './dto/bulk-upsert-scores.dto';
import { QueryScoresDto } from './dto/query-scores.dto';

@ApiTags('Academic Scores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/scores')
export class ScoresController {
    constructor(private readonly scores: ScoresService) { }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get()
    @ApiOperation({ summary: 'List scores with filters (by class, subject, term, student)' })
    async list(@Param('orgId') orgId: string, @Query() query: QueryScoresDto) {
        return this.scores.list(orgId, query);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get('sheet')
    @ApiOperation({ summary: 'Get a score entry sheet for a class-subject-term (all students in columns)' })
    async getScoreSheet(
        @Param('orgId') orgId: string,
        @Query() query: { classSubjectId: string; termId: string },
    ) {
        return this.scores.getScoreSheet(orgId, query.classSubjectId, query.termId);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('upsert')
    @ApiOperation({ summary: 'Create or update a single score entry' })
    async upsert(@Param('orgId') orgId: string, @Body() dto: UpsertScoreDto, @Req() req: any) {
        return this.scores.upsert(orgId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('bulk-upsert')
    @ApiOperation({ summary: 'Bulk upsert scores (entire class-subject score sheet)' })
    async bulkUpsert(@Param('orgId') orgId: string, @Body() dto: BulkUpsertScoresDto, @Req() req: any) {
        return this.scores.bulkUpsert(orgId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':scoreId/publish')
    @ApiOperation({ summary: 'Publish a score (makes it visible to students)' })
    async publish(@Param('orgId') orgId: string, @Param('scoreId') scoreId: string, @Req() req: any) {
        return this.scores.publish(orgId, scoreId, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('publish-batch')
    @ApiOperation({ summary: 'Publish all scores for a class-subject-term in one call' })
    async publishBatch(
        @Param('orgId') orgId: string,
        @Body() dto: { classSubjectId: string; termId: string },
        @Req() req: any,
    ) {
        return this.scores.publishBatch(orgId, dto.classSubjectId, dto.termId, req.user.id, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_DELETE')
    @Delete(':scoreId')
    @ApiOperation({ summary: 'Delete a score (only if not published)' })
    async remove(@Param('orgId') orgId: string, @Param('scoreId') scoreId: string, @Req() req: any) {
        return this.scores.remove(orgId, scoreId, req.user.id, req);
    }
}