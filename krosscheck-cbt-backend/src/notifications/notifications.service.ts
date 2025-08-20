// src/notifications/notifications.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface SendNotificationDto {
  userId: string;
  orgId?: string;
  type: string;
  title: string;
  message: string;
  meta?: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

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
    });
  }

  async getUserNotifications(userId: string, orgId?: string) {
    return this.prisma.notification.findMany({
      where: { userId, ...(orgId ? { orgId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(notificationId: string) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  async archive(notificationId: string) {
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { status: 'ARCHIVED' },
    });
  }

  async markAllAsRead(userId: string, orgId?: string) {
    return this.prisma.notification.updateMany({
      where: { userId, status: 'UNREAD', ...(orgId ? { orgId } : {}) },
      data: { status: 'READ', readAt: new Date() },
    });
  }
}
