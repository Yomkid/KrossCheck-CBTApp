import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AnalyticsFilterDto } from './dto/analytics.dto';
import { Response } from 'express';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/analytics')  // ← Changed to match pattern
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('courses/:courseId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get course analytics' })
  @ApiResponse({ status: 200, description: 'Course analytics data' })
  @Permissions('analytics:read', 'course:view')
  async getCourseAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
  ) {
    return this.analyticsService.getCourseAnalytics(courseId, orgId, filter);
  }

  @Get('courses')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all courses analytics' })
  @ApiResponse({ status: 200, description: 'All courses analytics' })
  @Permissions('analytics:read', 'course:view')
  async getAllCoursesAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
  ) {
    return this.analyticsService.getAllCoursesAnalytics(orgId, filter);
  }

  @Get('student/:userId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get student analytics' })
  @ApiResponse({ status: 200, description: 'Student analytics data' })
  @Permissions('analytics:read', 'user:view')
  async getStudentAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('userId') userId: string,
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
  ) {
    return this.analyticsService.getStudentAnalytics(userId, orgId, filter);
  }

  @Get('platform')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get platform analytics' })
  @ApiResponse({ status: 200, description: 'Platform analytics data' })
  @Permissions('analytics:read', 'admin')
  async getPlatformAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
  ) {
    return this.analyticsService.getPlatformAnalytics(orgId, filter);
  }

  @Get('revenue')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get revenue analytics' })
  @ApiResponse({ status: 200, description: 'Revenue analytics data' })
  @Permissions('analytics:read', 'finance:view')
  async getRevenueAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
  ) {
    return this.analyticsService.getRevenueAnalytics(orgId, filter);
  }

  @Get('engagement')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get engagement analytics' })
  @ApiResponse({ status: 200, description: 'Engagement analytics data' })
  @Permissions('analytics:read', 'course:view')
  async getEngagementAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
  ) {
    return this.analyticsService.getEngagementAnalytics(orgId, filter);
  }

  @Get('export/courses/:courseId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Export course analytics' })
  @Permissions('analytics:export', 'course:view')
  async exportCourseAnalytics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Query('format') format: 'csv' | 'excel' | 'pdf' = 'csv',
    @Query() filter: AnalyticsFilterDto,
    @Req() req: any,
    @Res() res: Response,
  ) {
    const result = await this.analyticsService.exportCourseAnalytics(
      courseId,
      orgId,
      filter,
      format,
    );

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.data);
  }
}