// /src/crosscheck/controllers/courses.controller.ts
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
import { CoursesService } from '../courses/courses.service';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { QueryCoursesDto } from '../dto/query-courses.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { OlevelRequirementDto } from '../dto/olevel-requirement.dto';
import { JambSubjectDto } from '../dto/jamb-subject.dto';

@Controller('crosscheck/courses')
@UseGuards(JwtAuthGuard)
// @Permissions('manage_courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) { }

  @Get()
  async list(@Query() query: QueryCoursesDto) {
    return this.coursesService.list(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  @Put(':id')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.coursesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async remove(@Param('id') id: string) {
    return this.coursesService.remove(id);
  }

  @Get(':id/olevel-requirements')
  async getOlevelRequirements(@Param('id') id: string) {
    return this.coursesService.getOlevelRequirements(id);
  }

  @Post(':id/olevel-requirements')
  async updateOlevelRequirements(
    @Param('id') id: string,
    @Body() body: { requirements: OlevelRequirementDto[] },
  ) {
    return this.coursesService.updateOlevelRequirements(id, body.requirements);
  }

  @Get(':id/jamb-subjects')
  async getJambSubjects(@Param('id') id: string) {
    return this.coursesService.getJambSubjects(id);
  }

  @Post(':id/jamb-subjects')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async updateJambSubjects(
    @Param('id') id: string,
    @Body() body: { subjects: JambSubjectDto[] },
  ) {
    return this.coursesService.updateJambSubjects(id, body.subjects);
  }

  @Get(':id/cutoff')
  async getCutoff(@Param('id') id: string) {
    return this.coursesService.getCutoff(id);
  }

  @Post(':id/cutoff')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async updateCutoff(
    @Param('id') id: string,
    @Body() body: { recommendedScore: number },
  ) {
    return this.coursesService.updateCutoff(id, body.recommendedScore);
  }
}