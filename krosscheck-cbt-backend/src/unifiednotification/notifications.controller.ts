// src/unifiednotification/notifications.controller.ts
import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Patch,
  Delete,
  Query,
  UseGuards,
  Req,
  Sse,
  MessageEvent,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto, BulkNotificationDto, UpdatePreferencesDto } from './dto/send-notification.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrgContextGuard } from 'src/auth/guards/org-context.guard';

@ApiTags('unified-notifications')
@Controller('unified-notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) { }

  // SSE stream for real-time notifications
  @Sse('stream')
  stream(@Req() req: any): Observable<MessageEvent> {
    const userId = req.user.id;
    return this.notificationsService.streamUserNotifications(userId);
  }

  // Get user's notifications
  @Get()
  async getUserNotifications(
    @Req() req: any,
    @Query('orgId') orgId?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const userId = req.user.id;
    return this.notificationsService.getUserNotifications(userId, orgId, {
      status,
      type,
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
    });
  }

  // Mark notification as read
  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @Req() req: any) {
    const userId = req.user.id;
    return this.notificationsService.markAsRead(id, userId);
  }

  // Mark all as read
  @Patch('read-all')
  async markAllAsRead(@Req() req: any, @Query('orgId') orgId?: string) {
    const userId = req.user.id;
    return this.notificationsService.markAllAsRead(userId, orgId);
  }

  // Archive notification
  @Patch(':id/archive')
  async archive(@Param('id') id: string, @Req() req: any) {
    const userId = req.user.id;
    return this.notificationsService.archive(id, userId);
  }

  // Get user preferences
  @Get('preferences')
  async getPreferences(@Req() req: any, @Query('orgId') orgId?: string) {
    const userId = req.user.id;
    return this.notificationsService.getUserPreferences(userId, orgId);
  }

  // Update preferences
  @Patch('preferences')
  async updatePreferences(@Req() req: any, @Query('orgId') orgId: string, @Body() data: UpdatePreferencesDto) {
    const userId = req.user.id;
    return this.notificationsService.updatePreferences(userId, orgId, data);
  }

  // Send to organization (no OrgContextGuard needed - uses permission guard)
  @Post('org/:orgId/send')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  @Permissions('notification:send_to_org')
  async sendToOrganization(
    @Param('orgId') orgId: string,
    @Body() data: Omit<SendNotificationDto, 'userId' | 'orgId'>,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.notificationsService.sendToOrganization(orgId, data, userId);
  }

  // Send to all users (system-wide)
  @Post('global/send')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  @Permissions('MENU_SYSTEM_CREATE')
  async sendToAllUsers(
    @Body() data: Omit<SendNotificationDto, 'userId' | 'orgId'>,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.notificationsService.sendToAllUsers(data, userId);
  }

  // Send bulk to specific users
  @Post('bulk/send')
  @UseGuards(PermissionsGuard)
  @Permissions('notification:send_to_users')
  async sendBulk(
    @Body() data: { userIds: string[]; type: string; title: string; message: string; channel?: string; meta?: any },
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.notificationsService.sendBulk({
      userIds: data.userIds,
      type: data.type as any,
      title: data.title,
      message: data.message,
      channel: data.channel as any,
      meta: data.meta,
    }, userId);
  }
}

@ApiTags('public-notifications')
@Controller('public/notifications')
export class PublicNotificationsController {
  constructor(private readonly notificationsService: NotificationsService) { }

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