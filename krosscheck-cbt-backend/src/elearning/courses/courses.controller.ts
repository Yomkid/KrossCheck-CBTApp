import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CourseService } from './courses.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateCourseDto,
  UpdateCourseDto,
  PublishCourseDto,
  CourseFilterDto,
  CourseResponseDto,
  CourseStatisticsDto,
  AddInstructorDto,
} from './dto/course.dto';

@ApiTags('courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
@Controller('courses')
export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new course' })
  @ApiResponse({ status: 201, type: CourseResponseDto })
  @Permissions('COURSE_CREATE')
  async createCourse(
    @Body() data: CreateCourseDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.createCourse(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all courses' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_READ')
  async getCourses(
    @Query() filter: CourseFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.getCourses(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  @Permissions('COURSE_READ')
  async getCourse(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.getCourse(id, userId, orgId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a course' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  @Permissions('COURSE_UPDATE')
  async updateCourse(
    @Param('id') id: string,
    @Body() data: UpdateCourseDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.updateCourse(id, data, userId, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_DELETE')
  async deleteCourse(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.courseService.deleteCourse(id, orgId);
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Publish a course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_PUBLISH')
  async publishCourse(
    @Param('id') id: string,
    @Body() data: PublishCourseDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.courseService.publishCourse(id, orgId);
  }

  @Post(':id/instructors')
  @ApiOperation({ summary: 'Add instructor to course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_MANAGE_INSTRUCTORS')
  async addInstructor(
    @Param('id') courseId: string,
    @Body() data: AddInstructorDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.addInstructor(courseId, data, userId, orgId);
  }

  @Delete(':id/instructors/:instructorId')
  @ApiOperation({ summary: 'Remove instructor from course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_MANAGE_INSTRUCTORS')
  async removeInstructor(
    @Param('id') courseId: string,
    @Param('instructorId') instructorId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.courseService.removeInstructor(courseId, instructorId, orgId);
  }

  @Get(':id/progress')
  @ApiOperation({ summary: 'Get course progress' })
  @ApiResponse({ status: 200 })
  async getCourseProgress(
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.getCourseProgress(courseId, userId, orgId);
  }

  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get course statistics' })
  @ApiResponse({ status: 200, type: CourseStatisticsDto })
  @Permissions('COURSE_VIEW_STATISTICS')
  async getCourseStatistics(
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.courseService.getCourseStatistics(courseId, orgId);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicate a course' })
  @ApiResponse({ status: 201, type: CourseResponseDto })
  @Permissions('COURSE_CREATE')
  async duplicateCourse(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.courseService.duplicateCourse(id, userId, orgId);
  }
}