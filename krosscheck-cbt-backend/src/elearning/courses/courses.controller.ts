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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CourseService } from './courses.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseFilterDto,
  CourseResponseDto,
  CourseStatisticsDto,
  AddInstructorDto,
} from './dto/course.dto';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';

@ApiTags('courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/courses')  // Remove class-level guards
export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new course' })
  @ApiResponse({ status: 201, type: CourseResponseDto })
  @UseGuards(PermissionsGuard)  // ← Move here
  @Permissions('COURSE_CREATE')
  async createCourse(
    @Param('orgId') orgId: string,
    @Body() data: CreateCourseDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.createCourse(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all courses' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)  // ← Move here
  @Permissions('COURSE_READ')
  async getCourses(
    @Param('orgId') orgId: string,
    @Query() filter: CourseFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.getCourses(filter, userId, orgId);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Get course by ID' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  @Permissions('COURSE_READ')
  async getCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.getCourse(id, userId, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Update a course' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  @Permissions('COURSE_UPDATE')
  async updateCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Body() data: UpdateCourseDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.updateCourse(id, data, userId, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Delete a course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_DELETE')
  async deleteCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.courseService.deleteCourse(id, orgId);
  }

  @Post(':id/publish')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Publish a course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_PUBLISH')
  async publishCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.courseService.publishCourse(id, orgId);
  }

  @Post(':id/instructors')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Add instructor to course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_MANAGE_INSTRUCTORS')
  async addInstructor(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Body() data: AddInstructorDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.addInstructor(courseId, data, userId, orgId);
  }

  @Delete(':id/instructors/:instructorId')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Remove instructor from course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_MANAGE_INSTRUCTORS')
  async removeInstructor(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Param('instructorId') instructorId: string,
    @Req() req: any,
  ) {
    return this.courseService.removeInstructor(courseId, instructorId, orgId);
  }

  @Get(':id/progress')
  // @UseGuards(JwtAuthGuard, OrgContextGuard)  // No permission needed for progress
  @ApiOperation({ summary: 'Get course progress' })
  @ApiResponse({ status: 200 })
  async getCourseProgress(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.getCourseProgress(courseId, userId, orgId);
  }

  @Get(':id/statistics')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Get course statistics' })
  @ApiResponse({ status: 200, type: CourseStatisticsDto })
  @Permissions('COURSE_VIEW_STATISTICS')
  async getCourseStatistics(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    return this.courseService.getCourseStatistics(courseId, orgId);
  }

  @Post(':id/duplicate')
  @UseGuards(PermissionsGuard)  // ← Move here
  @ApiOperation({ summary: 'Duplicate a course' })
  @ApiResponse({ status: 201, type: CourseResponseDto })
  @Permissions('COURSE_CREATE')
  async duplicateCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.duplicateCourse(id, userId, orgId);
  }
}