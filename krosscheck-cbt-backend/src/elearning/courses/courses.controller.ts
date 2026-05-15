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
  BadRequestException,
  NotFoundException,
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
import { WalletService } from '../../wallet/wallet.service';
import { TransactionCategory } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { PaystackService } from 'src/wallet/payment-gateways/paystack.service';

// ============================================
// ORGANIZATION-SCOPED COURSE CONTROLLER
// ============================================
@ApiTags('courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/courses')
export class CourseController {
  constructor(
    private readonly courseService: CourseService,
    private readonly reviewsService: CourseReviewsService,
  ) { }

  @Post()
  @ApiOperation({ summary: 'Create a new course' })
  @ApiResponse({ status: 201, type: CourseResponseDto })
  @UseGuards(PermissionsGuard)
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
  @ApiOperation({ summary: 'Get all courses in organization' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_READ')
  async getCourses(
    @Param('orgId') orgId: string,
    @Query() filter: CourseFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.courseService.getCourses(filter, userId, orgId);
  }


  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get published content by slug' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  async getCourseBySlug(
    @Param('orgId') orgId: string,
    @Param('slug') slug: string,
    @Req() req: any,

  ) {
    const userId = req.user.id;
    return this.courseService.getCourseBySlug(slug, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  @UseGuards(PermissionsGuard)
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
  @ApiOperation({ summary: 'Update a course' })
  @ApiResponse({ status: 200, type: CourseResponseDto })
  @UseGuards(PermissionsGuard)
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
  @ApiOperation({ summary: 'Delete a course' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_DELETE')
  async deleteCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.courseService.deleteCourse(id, orgId);
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Publish a course' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_PUBLISH')
  async publishCourse(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.courseService.publishCourse(id, orgId);
  }

  @Post(':id/instructors')
  @ApiOperation({ summary: 'Add instructor to course' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_MANAGE_INSTRUCTORS')
  async addInstructor(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Body() data: AddInstructorDto,
    @Req() req: any,
  ) {
    return this.courseService.addInstructor(courseId, data, orgId);
  }

  @Delete(':id/instructors/:instructorId')
  @ApiOperation({ summary: 'Remove instructor from course' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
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
  @ApiOperation({ summary: 'Get course statistics' })
  @ApiResponse({ status: 200, type: CourseStatisticsDto })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_VIEW_STATISTICS')
  async getCourseStatistics(
    @Param('orgId') orgId: string,
    @Param('id') courseId: string,
    @Req() req: any,
  ) {
    return this.courseService.getCourseStatistics(courseId, orgId);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicate a course' })
  @ApiResponse({ status: 201, type: CourseResponseDto })
  @UseGuards(PermissionsGuard)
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
  // REVIEW ENDPOINTS (Org-scoped)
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

  // Add to your existing CourseController class
  @Post(':id/toggle-public')
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_UPDATE')
  @ApiOperation({ summary: 'Toggle course public visibility' })
  async togglePublic(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Body() data: { isPublic: boolean },
    @Req() req: any,
  ) {
    return this.courseService.updateCourse(id, { isPublic: data.isPublic }, req.user.id, orgId);
  }

}

// ============================================
// PUBLIC COURSE CONTROLLER (Marketplace)
// ============================================
@ApiTags('public-courses')
@Controller('courses')
export class PublicCoursesController {
  constructor(
    private readonly courseService: CourseService,
    private prisma: PrismaService,
    private paystackService: PaystackService,
    private walletService: WalletService
  ) { }


  @Get('public')
  @ApiOperation({ summary: 'Get all public courses (marketplace)' })
  async getPublicCourses(@Query() filter: CourseFilterDto) {
    return this.courseService.getPublicCourses(filter);
  }

  @Get('public/:slug')
  async getPublicCourseBySlug(@Param('slug') slug: string, @Req() req: any) {
    const userId = req.user?.id;   // use optional chaining
    return this.courseService.getPublicCourseBySlug(slug, userId);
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

  @Get('public/:id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get your progress in a public course' })
  async getPublicCourseProgress(@Param('id') id: string, @Req() req: any) {
    return this.courseService.getCourseProgress(id, req.user.id);
  }



  // Add these methods to the existing PublicCoursesController
  /* The above TypeScript code is defining a method `enrollWithWallet` that is used to enroll a user in
  a public course using their wallet balance. Here's a breakdown of what the code is doing: */
 /* The above code is a TypeScript function that handles enrolling a user in a public course using
 their wallet balance. Here is a breakdown of what the code is doing: */
  // @Post('public/:courseId/enroll/wallet')
  // @UseGuards(JwtAuthGuard)
  // async enrollWithWallet(@Param('courseId') courseId: string, @Req() req: any) {
  //   const userId = req.user.id;
  //   const course = await this.courseService.getPublicCourse(courseId, userId);
  //   if (!course) throw new NotFoundException('Course not found');
  //   if (course.price <= 0) throw new BadRequestException('Course is free');

  //   // Debit wallet
  //   await this.walletService.debit({
  //     userId,
  //     amount: course.price,
  //     reference: `enroll_${courseId}_${userId}_${Date.now()}`,
  //     category: TransactionCategory.COURSE_PURCHASE,
  //     narration: `Enrollment in ${course.title}`,
  //   });

  //   // Create enrollment (no org needed)
  //   return this.courseService.enrollInPublicCourse(courseId, userId);
  // }

  @Post('public/:courseId/enroll/wallet')
  @UseGuards(JwtAuthGuard)
  async enrollWithWallet(@Param('courseId') courseId: string, @Req() req: any) {
    const userId = req.user.id;

    // First, verify the course is enrollable (without debiting)
    const course = await this.courseService.getPublicCourse(courseId, userId);
    if (!course) throw new NotFoundException('Course not found');
    if (course.price <= 0) throw new BadRequestException('Course is free');

    // Check if already enrolled
    const existing = await this.prisma.courseEnrollment.findFirst({
      where: { courseId, userId }
    });
    if (existing) throw new BadRequestException('Already enrolled');

    // Now perform debit and enrollment in a transaction
    const reference = `enroll_${courseId}_${userId}_${Date.now()}`;

    try {
      // Debit wallet (this creates a PENDING transaction)
      await this.walletService.debit({
        userId,
        amount: course.price,
        reference,
        category: TransactionCategory.COURSE_PURCHASE,
        narration: `Enrollment in ${course.title}`,
      });

      // Create enrollment
      const enrollment = await this.courseService.enrollInPublicCourse(courseId, userId);

      // Mark debit as successful
      await this.walletService.markSuccess(reference);

      return enrollment;
    } catch (error) {
      // If anything fails, refund the debit to avoid dangling pending transaction
      await this.walletService.refund(reference).catch(e => console.error('Refund failed', e));
      throw error;
    }
  }

  @Post('public/:courseId/payment/initialize')
  @UseGuards(JwtAuthGuard)
  async initializeCoursePayment(@Param('courseId') courseId: string, @Req() req: any) {
    const userId = req.user.id;
    const course = await this.courseService.getPublicCourse(courseId, userId);
    if (!course || course.price <= 0) throw new BadRequestException('Invalid course');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const reference = `course_${courseId}_${userId}_${Date.now()}`;
    const amount = course.price * 100; // Paystack expects kobo

    const payload = {
      email: user.email,
      amount,
      metadata: {
        type: 'course_enrollment',
        courseId,
        userId,
        reference,
      },
      callback_url: `${process.env.FRONTEND_URL}/dashboard/elearning/courses/${course.slug}/overview?payment=success`,
    };

    const response = await this.paystackService.initializeTransaction(payload);
    return {
      authorizationUrl: response.data.authorization_url,
      reference,
    };
  }

}