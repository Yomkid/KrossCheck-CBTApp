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
import { SubjectsService } from './subjects.service';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { QuerySubjectsDto } from './dto/query-subjects.dto';

@ApiTags('Academic Subjects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/subjects')
export class SubjectsController {
    constructor(private readonly subjects: SubjectsService) { }

    // 📌 List subjects
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get()
    @ApiOperation({ summary: 'List all subjects in an org' })
    async list(
        @Param('orgId') orgId: string,
        @Query() query: QuerySubjectsDto,
    ) {
        return this.subjects.list(orgId, query);
    }

    // 📌 Get single subject
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_READ')
    @Get(':subjectId')
    @ApiOperation({ summary: 'Get a single subject with assigned classes and teachers' })
    async getOne(
        @Param('orgId') orgId: string,
        @Param('subjectId') subjectId: string,
    ) {
        return this.subjects.getOne(orgId, subjectId);
    }

    // 📌 Create subject
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_CREATE')
    @Post()
    @ApiOperation({ summary: 'Create a new subject' })
    async create(
        @Param('orgId') orgId: string,
        @Body() dto: CreateSubjectDto,
        @Req() req: any,
    ) {
        return this.subjects.create(orgId, req.user.id, dto, req);
    }

    // 📌 Bulk create subjects
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_CREATE')
    @Post('bulk')
    @ApiOperation({ summary: 'Bulk create subjects' })
    async bulkCreate(
        @Param('orgId') orgId: string,
        @Body() dto: { subjects: CreateSubjectDto[] },
        @Req() req: any,
    ) {
        return this.subjects.bulkCreate(orgId, req.user.id, dto.subjects, req);
    }

    // 📌 Update subject
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':subjectId')
    @ApiOperation({ summary: 'Update a subject' })
    async update(
        @Param('orgId') orgId: string,
        @Param('subjectId') subjectId: string,
        @Body() dto: UpdateSubjectDto,
        @Req() req: any,
    ) {
        return this.subjects.update(orgId, subjectId, req.user.id, dto, req);
    }

    // 📌 Toggle subject active status
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_UPDATE')
    @Patch(':subjectId/toggle-status')
    @ApiOperation({ summary: 'Toggle a subject active or inactive' })
    async toggleStatus(
        @Param('orgId') orgId: string,
        @Param('subjectId') subjectId: string,
        @Req() req: any,
    ) {
        return this.subjects.toggleStatus(orgId, subjectId, req.user.id, req);
    }

    // 📌 Delete subject
    @UseGuards(PermissionsGuard)
    @Permissions('ACADEMIC_DELETE')
    @Delete(':subjectId')
    @ApiOperation({ summary: 'Delete a subject (only if not assigned to any class)' })
    async remove(
        @Param('orgId') orgId: string,
        @Param('subjectId') subjectId: string,
        @Req() req: any,
    ) {
        return this.subjects.remove(orgId, subjectId, req.user.id, req);
    }
}