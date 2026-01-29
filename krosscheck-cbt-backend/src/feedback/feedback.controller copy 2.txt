// src/feedback/feedback.controller.ts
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
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { BulkUpdateFeedbackDto } from './dto/bulk-update-feedback.dto';
import * as csv from 'fast-csv';
import { OrgContextGuard } from 'src/auth/guards/org-context.guard';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) { }

  // ======================
  // PUBLIC ENDPOINTS (No auth required)
  // ======================

  /**
   * Submit feedback (Public endpoint - no auth required)
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateFeedbackDto, @Req() req: any) {
    // Get userId from JWT if user is authenticated
    const userId = req.user?.id;
    return this.feedbackService.create(dto, userId);
  }

  // ======================
  // ADMIN ENDPOINTS (Require specific permissions)
  // ======================

  /**
   * Get all feedback with pagination and filters
   * Requires: FEEDBACK_READ
   */
  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_READ')
  async findAll(@Query() query: QueryFeedbackDto) {
    return this.feedbackService.findAll(query);
  }

  /**
   * Get feedback statistics
   * Requires: FEEDBACK_STATS_VIEW
   */
  @Get('stats')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_STATS_VIEW')
  async getStats() {
    return this.feedbackService.getFeedbackStats();
  }

  /**
   * Get recent feedback
   * Requires: FEEDBACK_READ
   */
  @Get('recent')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_READ')
  async getRecent(@Query('limit') limit?: number) {
    return this.feedbackService.getRecentFeedback(limit || 10);
  }

  /**
   * Get single feedback by ID
   * Requires: FEEDBACK_READ
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_READ')
  async findOne(@Param('id') id: string) {
    return this.feedbackService.findOne(id);
  }

  /**
   * Update feedback
   * Requires: FEEDBACK_MANAGE
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_MANAGE')
  async update(@Param('id') id: string, @Body() dto: UpdateFeedbackDto) {
    return this.feedbackService.update(id, dto);
  }

  /**
   * Delete feedback
   * Requires: FEEDBACK_MANAGE
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_MANAGE')
  async remove(@Param('id') id: string) {
    return this.feedbackService.remove(id);
  }

  /**
   * Bulk update feedback status
   * Requires: FEEDBACK_MANAGE
   */
  @Post('bulk/update')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_MANAGE')
  async bulkUpdate(@Body() dto: BulkUpdateFeedbackDto) {
    return this.feedbackService.bulkUpdateStatus(dto.ids, dto.status, dto.adminNotes);
  }

  /**
   * Export feedback as CSV
   * Requires: FEEDBACK_EXPORT
   */
  @Get('export/csv')
  @UseGuards(JwtAuthGuard, PermissionsGuard, OrgContextGuard)
  @Permissions('FEEDBACK_EXPORT')
  async exportCsv(@Query() query: QueryFeedbackDto, @Res() res: Response) {
    const feedbackData = await this.feedbackService.exportFeedback(query);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=feedback-export-${new Date().toISOString().split('T')[0]}.csv`);

    const csvStream = csv.format({ headers: true });

    // Pipe CSV data to response
    csvStream.pipe(res);

    feedbackData.forEach(row => csvStream.write(row));
    csvStream.end();
  }

  // Add this to your feedback controller temporarily
  @Get('test')
  @UseGuards(JwtAuthGuard)
  async test(@Req() req: any) {
    console.log('User in request:', req.user);
    console.log('User role:', req.user?.role);
    console.log('Is system admin?', req.user?.role?.isSystem);
    console.log('User permissions:', req.user?.permissions);

    return {
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        isSystemAdmin: req.user.role?.isSystem,
        permissions: req.user.permissions,
      }
    };
  }
}