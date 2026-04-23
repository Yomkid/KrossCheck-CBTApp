// src/notifications/public-notifications.controller.ts
import { Controller, Get, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('public-notifications')
@Controller('public/notifications')
export class PublicNotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('unread-count')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get unread notification count' })
  async getUnreadCount(@Req() req: any) {
    const userId = req.user.id;
    const result = await this.notificationsService.getUserNotifications(userId, undefined, { status: 'UNREAD', limit: 1 });
    return { unreadCount: result.unreadCount };
  }

  @Get('recent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get recent notifications' })
  async getRecent(@Req() req: any, @Query('limit') limit?: number) {
    const userId = req.user.id;
    const result = await this.notificationsService.getUserNotifications(userId, undefined, { limit: limit || 5 });
    return result.data;
  }
}