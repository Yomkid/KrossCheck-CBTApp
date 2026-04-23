import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { EnrollmentsService } from './enrollments.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { QueryEnrollmentsDto } from './dto/query-enrollments.dto';
import { PromoteStudentDto } from './dto/promote-student.dto';
import { BulkPromoteDto } from './dto/bulk-promote.dto';

@ApiTags('Academic Enrollments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/enrollments')
export class EnrollmentsController {
    constructor(private readonly enrollments: EnrollmentsService) { }

    // 📌 List enrollments
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get()
    @ApiOperation({ summary: 'List enrollments — filterable by student, class, session, status' })
    async list(
        @Param('orgId') orgId: string,
        @Query() query: QueryEnrollmentsDto,
    ) {
        return this.enrollments.list(orgId, query);
    }

    // 📌 Get single enrollment
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get(':enrollmentId')
    @ApiOperation({ summary: 'Get a single enrollment record' })
    async getOne(
        @Param('orgId') orgId: string,
        @Param('enrollmentId') enrollmentId: string,
    ) {
        return this.enrollments.getOne(orgId, enrollmentId);
    }

    // 📌 Enroll a student into a session + class
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_CREATE')
    @Post()
    @ApiOperation({ summary: 'Enroll a student into a session and class' })
    async create(
        @Param('orgId') orgId: string,
        @Body() dto: CreateEnrollmentDto,
        @Req() req: any,
    ) {
        return this.enrollments.create(orgId, req.user.id, dto, req);
    }

    // 📌 Promote a single student
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post(':enrollmentId/promote')
    @ApiOperation({
        summary:
            'Promote a student — marks current enrollment PROMOTED and creates a new enrollment in the next class/session',
    })
    async promote(
        @Param('orgId') orgId: string,
        @Param('enrollmentId') enrollmentId: string,
        @Body() dto: PromoteStudentDto,
        @Req() req: any,
    ) {
        return this.enrollments.promote(orgId, enrollmentId, req.user.id, dto, req);
    }

    // 📌 Repeat a student (keep same class, new session)
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post(':enrollmentId/repeat')
    @ApiOperation({
        summary:
            'Mark a student as repeating — closes current enrollment as REPEATED and re-enrolls in the same class for the new session',
    })
    async repeat(
        @Param('orgId') orgId: string,
        @Param('enrollmentId') enrollmentId: string,
        @Body() dto: PromoteStudentDto,
        @Req() req: any,
    ) {
        return this.enrollments.repeat(orgId, enrollmentId, req.user.id, dto, req);
    }

    // 📌 Bulk promote entire class
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Post('bulk-promote')
    @ApiOperation({
        summary:
            'Bulk promote all ACTIVE students in a class — uses the class progression map to determine target class',
    })
    async bulkPromote(
        @Param('orgId') orgId: string,
        @Body() dto: BulkPromoteDto,
        @Req() req: any,
    ) {
        return this.enrollments.bulkPromote(orgId, req.user.id, dto, req);
    }

    // 📌 Update enrollment status (transfer / withdraw)
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':enrollmentId/status')
    @ApiOperation({ summary: 'Update enrollment status — TRANSFERRED or WITHDRAWN' })
    async updateStatus(
        @Param('orgId') orgId: string,
        @Param('enrollmentId') enrollmentId: string,
        @Body() dto: { status: string; note?: string },
        @Req() req: any,
    ) {
        return this.enrollments.updateStatus(
            orgId,
            enrollmentId,
            req.user.id,
            dto,
            req,
        );
    }

    // 📌 Delete enrollment (only if no scores)
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_DELETE')
    @Delete(':enrollmentId')
    @ApiOperation({ summary: 'Delete an enrollment record (only if no scores have been entered)' })
    async remove(
        @Param('orgId') orgId: string,
        @Param('enrollmentId') enrollmentId: string,
        @Req() req: any,
    ) {
        return this.enrollments.remove(orgId, enrollmentId, req.user.id, req);
    }
}