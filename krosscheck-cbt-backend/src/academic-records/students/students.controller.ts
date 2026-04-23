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
import { StudentsService } from './students.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { QueryStudentsDto } from './dto/query-students.dto';

@ApiTags('Academic Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/students')
export class StudentsController {
    constructor(private readonly students: StudentsService) { }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get()
    @ApiOperation({ summary: 'List all student profiles in an org' })
    async list(@Param('orgId') orgId: string, @Query() query: QueryStudentsDto) {
        return this.students.list(orgId, query);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get(':studentId')
    @ApiOperation({ summary: 'Get a single student profile with enrollment history' })
    async getOne(
        @Param('orgId') orgId: string,
        @Param('studentId') studentId: string,
    ) {
        return this.students.getOne(orgId, studentId);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_CREATE')
    @Post()
    @ApiOperation({ summary: 'Create a student profile (links an existing User to an academic record)' })
    async create(
        @Param('orgId') orgId: string,
        @Body() dto: CreateStudentDto,
        @Req() req: any,
    ) {
        return this.students.create(orgId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':studentId')
    @ApiOperation({ summary: 'Update a student profile' })
    async update(
        @Param('orgId') orgId: string,
        @Param('studentId') studentId: string,
        @Body() dto: UpdateStudentDto,
        @Req() req: any,
    ) {
        return this.students.update(orgId, studentId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':studentId/status')
    @ApiOperation({ summary: 'Update student status — ACTIVE, GRADUATED, WITHDRAWN, SUSPENDED' })
    async updateStatus(
        @Param('orgId') orgId: string,
        @Param('studentId') studentId: string,
        @Body() dto: { status: string; note?: string },
        @Req() req: any,
    ) {
        return this.students.updateStatus(orgId, studentId, req.user.id, dto, req);
    }

    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_DELETE')
    @Delete(':studentId')
    @ApiOperation({ summary: 'Delete a student profile (only if no enrollments or scores exist)' })
    async remove(
        @Param('orgId') orgId: string,
        @Param('studentId') studentId: string,
        @Req() req: any,
    ) {
        return this.students.remove(orgId, studentId, req.user.id, req);
    }
}