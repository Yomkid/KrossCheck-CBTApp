// src/analytics/analytics.controller.ts
import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard/overview')
  async getDashboardOverview(
    @Req() request: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getDashboardOverview(request, {
      startDate,
      endDate,
    });
  }

  @Get('sector/:sectorId')
  async getSectorAnalytics(
    @Param('sectorId') sectorId: string,
    @Req() request: any,
  ) {
    return this.analyticsService.getSectorAnalytics(sectorId, request);
  }

  @Get('exam/:examId')
  async getExamAnalytics(@Param('examId') examId: string, @Req() request: any) {
    return this.analyticsService.getExamAnalytics(examId, request);
  }

  @Get('user/:userId')
  async getUserAnalytics(@Param('userId') userId: string, @Req() request: any) {
    return this.analyticsService.getUserAnalytics(userId, request);
  }
}
