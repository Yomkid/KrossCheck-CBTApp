// src/notifications/notifications.controller.ts
import {
  Controller, Get, Patch, Param, Query, Post, Body, Sse,
  MessageEvent,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { Observable } from 'rxjs';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) { }

  // 📋 Get all notifications for a user
  @Get(':userId')
  async getUserNotifications(
    @Param('userId') userId: string,
    @Query('orgId') orgId?: string,
  ) {
    return this.notificationsService.getUserNotifications(userId, orgId);
  }

  // 📩 Send a notification manually (optional endpoint)
  @Post()
  async sendNotification(@Body() body: any) {
    return this.notificationsService.send(body);
  }

  // ✅ Mark as read
  @Patch('read/:id')
  async markAsRead(@Param('id') id: string) {
    return this.notificationsService.markAsRead(id);
  }

  // 📦 Archive
  @Patch('archive/:id')
  async archive(@Param('id') id: string) {
    return this.notificationsService.archive(id);
  }

  // ✅ Mark all as read
  @Patch('read-all/:userId')
  async markAllAsRead(
    @Param('userId') userId: string,
    @Query('orgId') orgId?: string,
  ) {
    return this.notificationsService.markAllAsRead(userId, orgId);
  }

  // ✅ SSE stream endpoint
  @Sse('stream/:userId')
  streamNotifications(@Param('userId') userId: string): Observable<MessageEvent> {
    // Replace this with real-time DB/pubsub logic
    return this.notificationsService.streamUserNotifications(userId)
  }
}
