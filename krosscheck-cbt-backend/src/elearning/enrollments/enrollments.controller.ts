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
import { EnrollmentService } from './enrollments.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateEnrollmentDto,
  UpdateEnrollmentDto,
  EnrollmentFilterDto,
  EnrollmentResponseDto,
  EnrollmentStatisticsDto,
  BulkEnrollmentDto,
  TransferEnrollmentDto,
} from './dto/enrollment.dto';

@ApiTags('enrollments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/enrollments')  // ← Changed to match pattern
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  @Post()
  @ApiOperation({ summary: 'Enroll in a course' })
  @ApiResponse({ status: 201, type: EnrollmentResponseDto })
  async createEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateEnrollmentDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.createEnrollment(data, userId, orgId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all enrollments' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  @Permissions('enrollment:read', 'course:view')
  async getEnrollments(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.getEnrollments(filter, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get enrollment by ID' })
  @ApiResponse({ status: 200, type: EnrollmentResponseDto })
  async getEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.getEnrollmentById(id, userId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update an enrollment' })
  @ApiResponse({ status: 200, type: EnrollmentResponseDto })
  @Permissions('enrollment:update', 'course:instructor')
  async updateEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateEnrollmentDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.updateEnrollment(id, data, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel an enrollment' })
  @ApiResponse({ status: 200 })
  async cancelEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.cancelEnrollment(id, userId);
  }

  @Get('course/:courseId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get enrollments for a course' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  @Permissions('enrollment:read', 'course:view')
  async getCourseEnrollments(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.getCourseEnrollments(courseId, filter, orgId);
  }

  @Get('user/:userId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get user enrollments' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  @Permissions('enrollment:read', 'course:view')
  async getUserEnrollments(
    @Param('orgId') orgId: string,  // ← Added
    @Param('userId') userId: string,
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.getUserEnrollments(userId, filter, orgId);
  }

  @Get('my/enrollments')
  @ApiOperation({ summary: 'Get current user enrollments' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  async getMyEnrollments(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.getUserEnrollments(userId, filter, orgId);
  }

  @Get('course/:courseId/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get course enrollment statistics' })
  @ApiResponse({ status: 200, type: EnrollmentStatisticsDto })
  @Permissions('enrollment:view_statistics', 'course:view_analytics')
  async getCourseEnrollmentStats(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    return this.enrollmentService.getCourseEnrollmentStats(courseId, orgId);
  }

  @Post('bulk')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Bulk enroll users in a course' })
  @ApiResponse({ status: 201 })
  @Permissions('enrollment:bulk_create', 'course:admin')
  async bulkEnroll(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: BulkEnrollmentDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.bulkEnroll(data, orgId);
  }

  @Patch(':id/transfer')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Transfer enrollment to another user' })
  @ApiResponse({ status: 200 })
  @Permissions('enrollment:transfer', 'course:admin')
  async transferEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: TransferEnrollmentDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.transferEnrollment(id, data, orgId);
  }

  @Post(':id/complete')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Mark enrollment as complete' })
  @ApiResponse({ status: 200 })
  @Permissions('enrollment:complete', 'course:instructor')
  async completeEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.enrollmentService.completeEnrollment(id, orgId);
  }

  @Delete(':id/complete')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Unmark enrollment as complete' })
  @ApiResponse({ status: 200 })
  @Permissions('enrollment:complete', 'course:instructor')
  async uncompleteEnrollment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.enrollmentService.uncompleteEnrollment(id, orgId);
  }

  @Get(':id/progress')
  @ApiOperation({ summary: 'Get enrollment progress details' })
  @ApiResponse({ status: 200 })
  async getEnrollmentProgress(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.getEnrollmentProgress(id, userId);
  }

  @Put(':id/last-accessed')
  @ApiOperation({ summary: 'Update last accessed time' })
  @ApiResponse({ status: 200 })
  async updateLastAccessed(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.updateLastAccessed(id, userId);
  }

  @Get('platform/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get platform enrollment statistics' })
  @ApiResponse({ status: 200, type: EnrollmentStatisticsDto })
  @Permissions('enrollment:view_statistics', 'platform:admin')
  async getPlatformStatistics(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    return this.enrollmentService.getPlatformStatistics(filter, orgId);
  }
}

// ============================================
// PUBLIC ENROLLMENT CONTROLLER (Marketplace)
// ============================================

  // enrollments.controller.ts – add this new controller

@ApiTags('enrollments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)  // ← no OrgContextGuard
@Controller('enrollments')
export class MyEnrollmentsController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user enrollments (all orgs + public)' })
  async getMyEnrollments(@Req() req: any) {
    const userId = req.user.id;
    return this.enrollmentService.getUserEnrollmentsGlobal(userId);
  }
}