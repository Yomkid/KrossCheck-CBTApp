// /src/crosscheck/schools/schools.controller.ts
import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Param,
    Body,
    Query,
    UseGuards,
} from '@nestjs/common';
import { SchoolsService } from './schools.service';
import { CreateSchoolDto } from '../dto/create-school.dto';
import { UpdateSchoolDto } from '../dto/update-school.dto';
import { QuerySchoolsDto } from '../dto/query-schools.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { UpdateSchoolCategoryDto } from '../dto/update-school-category.dto';
import { CreateSchoolCategoryDto } from '../dto/create-school-category.dto';

@Controller('crosscheck/schools')
@UseGuards(JwtAuthGuard)
export class SchoolsController {
    constructor(private readonly schoolsService: SchoolsService) { }

    @Get()
    async list(@Query() query: QuerySchoolsDto) {
        return this.schoolsService.list(query);
    }

    // ============================================================
    // SCHOOL CATEGORIES ENDPOINTS
    // ============================================================

    @Get('categories')
    async listCategories() {
        return this.schoolsService.listCategories();
    }

    @Get('categories/:id')
    async findOneCategory(@Param('id') id: string) {
        return this.schoolsService.findOneCategory(id);
    }

    @Post('categories')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async createCategory(@Body() dto: CreateSchoolCategoryDto) {
        return this.schoolsService.createCategory(dto);
    }

    @Put('categories/:id')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async updateCategory(
        @Param('id') id: string,
        @Body() dto: UpdateSchoolCategoryDto,
    ) {
        return this.schoolsService.updateCategory(id, dto);
    }

    @Delete('categories/:id')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async removeCategory(@Param('id') id: string) {
        return this.schoolsService.removeCategory(id);
    }


    // Get course cutoffs for a school
    @Get(':id/cutoffs')
    async getCourseCutoffs(
        @Param('id') id: string,
        @Query('admissionYearId') admissionYearId?: string,
    ) {
        return this.schoolsService.getCourseCutoffs(id, admissionYearId);
    }

    // Upsert a course cutoff
    @Post(':id/cutoffs')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async upsertCourseCutoff(
        @Param('id') id: string,
        @Body() dto: { courseId: string; admissionYearId: string; cutoffScore: number },
    ) {
        return this.schoolsService.upsertCourseCutoff(id, dto);
    }

    // Get subject overrides for a school course
    @Get(':id/courses/:courseId/overrides')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async getSubjectOverrides(
        @Param('id') id: string,
        @Param('courseId') courseId: string,
    ) {
        return this.schoolsService.getSubjectOverrides(id, courseId);
    }

    // Upsert a subject override
    @Post(':id/courses/:courseId/overrides')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async upsertSubjectOverride(
        @Param('id') id: string,
        @Param('courseId') courseId: string,
        @Body() dto: { subjectId: string; ruleType: 'required' | 'forbidden'; note?: string },
    ) {
        return this.schoolsService.upsertSubjectOverride(id, courseId, dto);
    }

    // Delete a subject override
    @Delete(':id/overrides/:overrideId')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async removeSubjectOverride(
        @Param('id') id: string,
        @Param('overrideId') overrideId: string,
    ) {
        return this.schoolsService.removeSubjectOverride(id, overrideId);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.schoolsService.findOne(id);
    }

    @Post()
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async create(@Body() dto: CreateSchoolDto) {
        return this.schoolsService.create(dto);
    }

    @Put(':id')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async update(@Param('id') id: string, @Body() dto: UpdateSchoolDto) {
        return this.schoolsService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(OrgContextGuard, PermissionsGuard)
    async remove(@Param('id') id: string) {
        return this.schoolsService.remove(id);
    }
}