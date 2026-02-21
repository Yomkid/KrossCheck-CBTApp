// src/activities/activities.controller.ts
import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get('sector/:sectorId')
  @UseGuards(JwtAuthGuard)
  async getSectorActivities(
    @Param('sectorId') sectorId: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
    @Query('type') type?: string
  ) {
    return this.activitiesService.getSectorActivities(
      sectorId,
      limit ? parseInt(limit) : 20,
      page ? parseInt(page) : 1,
      type
    );
  }

  @Get('exam/:examId')
  @UseGuards(JwtAuthGuard)
  async getExamActivities(
    @Param('examId') examId: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string
  ) {
    return this.activitiesService.getExamActivities(
      examId,
      limit ? parseInt(limit) : 20,
      page ? parseInt(page) : 1
    );
  }

  @Get('user/:userId')
  @UseGuards(JwtAuthGuard)
  async getUserActivities(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string
  ) {
    return this.activitiesService.getUserActivities(
      userId,
      limit ? parseInt(limit) : 20,
      page ? parseInt(page) : 1
    );
  }

  @Get('recent')
  @UseGuards(JwtAuthGuard)
  async getRecentActivities(
    @Query('limit') limit?: string
  ) {
    return this.activitiesService.getRecentActivities(
      limit ? parseInt(limit) : 50
    );
  }
}