// src/notifications/notifications.service.ts
import { Injectable, MessageEvent } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { Observable, interval, map } from 'rxjs'
import { SendNotificationDto } from './dto/send-notification.dto'

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  // 🔥 SSE stream — currently fake, replace later with pub/sub or Prisma events
  streamUserNotifications(userId: string): Observable<MessageEvent> {
    return interval(5000).pipe(
      map((count) => ({
        data: JSON.stringify({
          id: count,
          userId,
          message: `Notification ${count} for ${userId}`,
          createdAt: new Date().toISOString(),
        }),
      })),
    )
  }

  async send(data: SendNotificationDto) {
    return this.prisma.notification.create({
      data: {
        userId: data.userId,
        orgId: data.orgId ?? null,
        type: data.type,
        title: data.title,
        message: data.message,
        meta: data.meta ?? {},
      },
    })
  }

  async getUserNotifications(userId: string, orgId?: string) {
    return this.prisma.notification.findMany({
      where: { userId, ...(orgId ? { orgId } : {}) },
      orderBy: { createdAt: 'desc' },
    })
  }

  async markAsRead(notificationId: string) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { status: 'READ', readAt: new Date() },
    })
  }

  async archive(notificationId: string) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { status: 'ARCHIVED' },
    })
  }

  async markAllAsRead(userId: string, orgId?: string) {
    return this.prisma.notification.updateMany({
      where: { userId, status: 'UNREAD', ...(orgId ? { orgId } : {}) },
      data: { status: 'READ', readAt: new Date() },
    })
  }
}
