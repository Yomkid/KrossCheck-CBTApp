// src/analytics/analytics.controller.ts
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('sector/:sectorId')
  @UseGuards(JwtAuthGuard)
  async getSectorAnalytics(@Param('sectorId') sectorId: string) {
    return this.analyticsService.getSectorAnalytics(sectorId);
  }

  @Get('exam/:examId')
  @UseGuards(JwtAuthGuard)
  async getExamAnalytics(@Param('examId') examId: string) {
    return this.analyticsService.getExamAnalytics(examId);
  }

  @Get('user/:userId')
  @UseGuards(JwtAuthGuard)
  async getUserAnalytics(@Param('userId') userId: string) {
    return this.analyticsService.getUserAnalytics(userId);
  }
}