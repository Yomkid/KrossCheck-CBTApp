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
@Controller('enrollments')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  @Post()
  @ApiOperation({ summary: 'Enroll in a course' })
  @ApiResponse({ status: 201, type: EnrollmentResponseDto })
  async createEnrollment(
    @Body() data: CreateEnrollmentDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.enrollmentService.createEnrollment(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all enrollments' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:read', 'course:view')
  async getEnrollments(
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.getEnrollments(filter, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get enrollment by ID' })
  @ApiResponse({ status: 200, type: EnrollmentResponseDto })
  async getEnrollment(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.getEnrollmentById(id, userId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an enrollment' })
  @ApiResponse({ status: 200, type: EnrollmentResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:update', 'course:instructor')
  async updateEnrollment(
    @Param('id') id: string,
    @Body() data: UpdateEnrollmentDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.updateEnrollment(id, data, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel an enrollment' })
  @ApiResponse({ status: 200 })
  async cancelEnrollment(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.cancelEnrollment(id, userId);
  }

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Get enrollments for a course' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:read', 'course:view')
  async getCourseEnrollments(
    @Param('courseId') courseId: string,
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.getCourseEnrollments(courseId, filter, orgId);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get user enrollments' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:read', 'course:view')
  async getUserEnrollments(
    @Param('userId') userId: string,
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.getUserEnrollments(userId, filter, orgId);
  }

  @Get('my/enrollments')
  @ApiOperation({ summary: 'Get current user enrollments' })
  @ApiResponse({ status: 200, type: [EnrollmentResponseDto] })
  async getMyEnrollments(
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.enrollmentService.getUserEnrollments(userId, filter, orgId);
  }

  @Get('course/:courseId/statistics')
  @ApiOperation({ summary: 'Get course enrollment statistics' })
  @ApiResponse({ status: 200, type: EnrollmentStatisticsDto })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:view_statistics', 'course:view_analytics')
  async getCourseEnrollmentStats(
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.getCourseEnrollmentStats(courseId, orgId);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Bulk enroll users in a course' })
  @ApiResponse({ status: 201 })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:bulk_create', 'course:admin')
  async bulkEnroll(
    @Body() data: BulkEnrollmentDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.bulkEnroll(data, orgId);
  }

  @Patch(':id/transfer')
  @ApiOperation({ summary: 'Transfer enrollment to another user' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:transfer', 'course:admin')
  async transferEnrollment(
    @Param('id') id: string,
    @Body() data: TransferEnrollmentDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.transferEnrollment(id, data, orgId);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark enrollment as complete' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:complete', 'course:instructor')
  async completeEnrollment(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.completeEnrollment(id, orgId);
  }

  @Delete(':id/complete')
  @ApiOperation({ summary: 'Unmark enrollment as complete' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:complete', 'course:instructor')
  async uncompleteEnrollment(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.uncompleteEnrollment(id, orgId);
  }

  @Get(':id/progress')
  @ApiOperation({ summary: 'Get enrollment progress details' })
  @ApiResponse({ status: 200 })
  async getEnrollmentProgress(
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
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.enrollmentService.updateLastAccessed(id, userId);
  }

  @Get('platform/statistics')
  @ApiOperation({ summary: 'Get platform enrollment statistics' })
  @ApiResponse({ status: 200, type: EnrollmentStatisticsDto })
  @UseGuards(PermissionsGuard)
  @Permissions('enrollment:view_statistics', 'platform:admin')
  async getPlatformStatistics(
    @Query() filter: EnrollmentFilterDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.enrollmentService.getPlatformStatistics(filter, orgId);
  }
}