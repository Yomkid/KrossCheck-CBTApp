// src/notifications/notifications.controller.ts
import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Patch,
  Delete,
  Sse,
  MessageEvent,
} from '@nestjs/common'
import { Observable } from 'rxjs'
import { NotificationsService } from './notifications.service'
import { SendNotificationDto } from './dto/send-notification.dto'

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // ✅ SSE endpoint
  @Sse('stream/:userId')
  stream(@Param('userId') userId: string): Observable<MessageEvent> {
    return this.notificationsService.streamUserNotifications(userId)
  }

  // ✅ Create notification
  @Post()
  send(@Body() dto: SendNotificationDto) {
    return this.notificationsService.send(dto)
  }

  // ✅ Get notifications
  @Get(':userId')
  getUserNotifications(@Param('userId') userId: string) {
    return this.notificationsService.getUserNotifications(userId)
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string) {
    return this.notificationsService.markAsRead(id)
  }

  @Patch(':id/archive')
  archive(@Param('id') id: string) {
    return this.notificationsService.archive(id)
  }

  @Patch(':userId/read-all')
  markAllAsRead(@Param('userId') userId: string) {
    return this.notificationsService.markAllAsRead(userId)
  }
}
