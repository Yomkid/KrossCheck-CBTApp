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
import { CourseReviewsService } from './reviews.service';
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
import {
  CreateReviewDto,
  UpdateReviewDto,
  ReviewFilterDto,
  ReviewResponseDto,
  ReviewStatisticsDto,
} from './dto/review.dto';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';

@ApiTags('courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/courses')  // Remove class-level guards
export class CourseController {
  constructor(
    private readonly courseService: CourseService,
    private readonly reviewsService: CourseReviewsService,
  ) { }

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
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Add instructor to course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_MANAGE_INSTRUCTORS')
  async addInstructor(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Body() data: AddInstructorDto,
    @Req() req: any,
  ) {
    // Remove the userId parameter - service doesn't need it
    return this.courseService.addInstructor(courseId, data, orgId);
  }

  @Delete(':id/instructors/:instructorId')
  @UseGuards(PermissionsGuard)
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

  // ============================================
  // REVIEW ENDPOINTS
  // ============================================

  @Get(':id/reviews')
  @ApiOperation({ summary: 'Get course reviews' })
  @ApiResponse({ status: 200 })
  async getCourseReviews(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Query() filter: ReviewFilterDto,
  ) {
    return this.reviewsService.getCourseReviews(courseId, orgId, filter);
  }

  @Get(':id/reviews/statistics')
  @ApiOperation({ summary: 'Get course review statistics' })
  @ApiResponse({ status: 200, type: ReviewStatisticsDto })
  async getReviewStatistics(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.reviewsService.getReviewStatistics(courseId, orgId, userId);
  }

  @Post(':id/reviews')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a course review' })
  @ApiResponse({ status: 201, type: ReviewResponseDto })
  @Permissions('COURSE_REVIEW_CREATE')
  async createReview(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Body() data: CreateReviewDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.reviewsService.createReview(courseId, userId, orgId, data);
  }

  @Put(':id/reviews')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update your course review' })
  @ApiResponse({ status: 200, type: ReviewResponseDto })
  @Permissions('COURSE_REVIEW_UPDATE')
  async updateReview(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Body() data: UpdateReviewDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.reviewsService.updateReview(courseId, userId, orgId, data);
  }

  @Delete(':id/reviews')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete your course review' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_REVIEW_DELETE')
  async deleteReview(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.reviewsService.deleteReview(courseId, userId, orgId);
  }


  // NEW: Public marketplace endpoints
  @Get('public')
  @ApiOperation({ summary: 'Get all public courses (marketplace)' })
  async getPublicCourses(@Query() filter: CourseFilterDto) {
    return this.courseService.getPublicCourses(filter);
  }
  
  @Get('public/:id')
  @ApiOperation({ summary: 'Get public course details' })
  async getPublicCourse(@Param('id') id: string, @Req() req: any) {
    const userId = req.user?.id;
    return this.courseService.getPublicCourse(id, userId);
  }
  
  @Post('public/:id/enroll')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enroll in a public course' })
  async enrollInPublicCourse(@Param('id') id: string, @Req() req: any) {
    return this.courseService.enrollInPublicCourse(id, req.user.id);
  }
  
  // Optional: Public course progress (no org needed)
  @Get('public/:id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get your progress in a public course' })
  async getPublicCourseProgress(@Param('id') id: string, @Req() req: any) {
    return this.courseService.getCourseProgress(id, req.user.id);
  }
}