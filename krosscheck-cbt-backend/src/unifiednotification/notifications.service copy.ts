// src/notifications/notifications.service.ts
import { Injectable, Logger, OnModuleInit, NotFoundException, ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Observable, Observer } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { SendNotificationDto, BulkNotificationDto } from './dto/send-notification.dto';

interface QueuedEmail {
    notificationId: string | null;
    userId: string;
    email: string;
    title: string;
    message: string;
    meta?: any;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
    private readonly logger = new Logger(NotificationsService.name);
    private emailQueue: QueuedEmail[] = [];
    private isProcessingQueue = false;

    constructor(
        private prisma: PrismaService,
        private mailService: MailService,
        private eventEmitter: EventEmitter2,
    ) { }

    async onModuleInit() {
        this.processEmailQueue();
    }

    // ============================================
    // CORE NOTIFICATION METHODS
    // ============================================

    async send(data: SendNotificationDto) {
        const { userId, orgId, type, title, message, channel = 'BOTH', meta = {} } = data;

        const preferences = await this.getUserPreferences(userId, orgId);
        const shouldSendInApp = this.shouldSendInApp(type, preferences, channel);
        const shouldSendEmail = this.shouldSendEmail(type, preferences, channel);

        let notification: any = null;

        if (shouldSendInApp) {
            notification = await this.prisma.notification.create({
                data: {
                    userId,
                    orgId,
                    type,
                    channel: shouldSendEmail ? 'BOTH' : 'IN_APP',
                    title,
                    message,
                    meta,
                    status: 'UNREAD',
                },
                include: { user: true },
            });
        }

        if (shouldSendEmail && notification) {
            await this.queueEmail(notification.id, userId, title, message, meta);
        } else if (shouldSendEmail && !notification) {
            await this.sendEmailOnly(userId, title, message, meta);
        }

        if (shouldSendInApp && notification) {
            this.eventEmitter.emit(`notification.${userId}`, notification);
        }

        return notification;
    }

    async sendBulk(data: BulkNotificationDto) {
        const { userIds, orgId, type, title, message, channel = 'BOTH', meta = {} } = data;

        const results = {
            total: userIds.length,
            inAppSuccess: 0,
            emailQueued: 0,
            failed: 0,
            errors: [] as any[],
        };

        const notifications: any[] = [];

        for (const userId of userIds) {
            try {
                const preferences = await this.getUserPreferences(userId, orgId);
                const shouldSendInApp = this.shouldSendInApp(type, preferences, channel);
                const shouldSendEmail = this.shouldSendEmail(type, preferences, channel);

                let notification: any = null;

                if (shouldSendInApp) {
                    notification = await this.prisma.notification.create({
                        data: {
                            userId,
                            orgId,
                            type,
                            channel: shouldSendEmail ? 'BOTH' : 'IN_APP',
                            title,
                            message,
                            meta,
                            status: 'UNREAD',
                        },
                    });
                    results.inAppSuccess++;
                    notifications.push(notification);
                }

                if (shouldSendEmail) {
                    const user = await this.prisma.user.findUnique({
                        where: { id: userId },
                        select: { email: true, firstName: true, lastName: true },
                    });

                    if (user?.email) {
                        await this.queueEmail(notification?.id || null, userId, title, message, {
                            ...meta,
                            userName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
                        });
                        results.emailQueued++;
                    }
                }
            } catch (error: any) {
                results.failed++;
                results.errors.push({ userId, error: error.message });
            }
        }

        notifications.forEach(notification => {
            this.eventEmitter.emit(`notification.${notification.userId}`, notification);
        });

        return results;
    }

    async sendToOrganization(orgId: string, data: Omit<SendNotificationDto, 'userId' | 'orgId'>) {
        const memberships = await this.prisma.membership.findMany({
            where: {
                orgId,
                status: 'ACTIVE',
            },
            include: { user: true },
        });

        const userIds = memberships.map(m => m.userId);

        return this.sendBulk({
            ...data,
            userIds,
            orgId,
        });
    }

    async sendToAllUsers(data: Omit<SendNotificationDto, 'userId' | 'orgId'>, userId: string) {
        // Check permission via the user's role - no hardcoded strings
        const hasGlobalPermission = await this.hasGlobalNotificationPermission(userId);
        if (!hasGlobalPermission) {
            throw new ForbiddenException('You do not have permission to send global notifications');
        }

        const users = await this.prisma.user.findMany({
            where: { status: 'ACTIVE' },
            select: { id: true, email: true },
        });

        const userIds = users.map(u => u.id);

        return this.sendBulk({
            ...data,
            userIds,
        });
    }

    // ============================================
    // USER NOTIFICATIONS (GET)
    // ============================================

    async getUserNotifications(userId: string, orgId?: string, filter?: { status?: string; type?: string; limit?: number; offset?: number }) {
        const where: any = { userId };

        if (orgId) where.orgId = orgId;
        if (filter?.status) where.status = filter.status;
        if (filter?.type) where.type = filter.type;

        const [notifications, total] = await Promise.all([
            this.prisma.notification.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                take: filter?.limit || 50,
                skip: filter?.offset || 0,
            }),
            this.prisma.notification.count({ where }),
        ]);

        const unreadCount = await this.prisma.notification.count({
            where: { userId, status: 'UNREAD', ...(orgId ? { orgId } : {}) },
        });

        return {
            data: notifications,
            total,
            unreadCount,
            hasMore: (filter?.offset || 0) + notifications.length < total,
        };
    }

    async markAsRead(notificationId: string, userId: string) {
        const notification = await this.prisma.notification.findFirst({
            where: { id: notificationId, userId },
        });

        if (!notification) {
            throw new NotFoundException('Notification not found');
        }

        return this.prisma.notification.update({
            where: { id: notificationId },
            data: { status: 'READ', readAt: new Date() },
        });
    }

    async markAllAsRead(userId: string, orgId?: string) {
        return this.prisma.notification.updateMany({
            where: {
                userId,
                status: 'UNREAD',
                ...(orgId ? { orgId } : {}),
            },
            data: { status: 'READ', readAt: new Date() },
        });
    }

    async archive(notificationId: string, userId: string) {
        const notification = await this.prisma.notification.findFirst({
            where: { id: notificationId, userId },
        });

        if (!notification) {
            throw new NotFoundException('Notification not found');
        }

        return this.prisma.notification.update({
            where: { id: notificationId },
            data: { status: 'ARCHIVED' },
        });
    }

    // ============================================
    // PREFERENCES
    // ============================================

    // In notifications.service.ts, fix the getUserPreferences method:

    async getUserPreferences(userId: string, orgId?: string) {
        let preferences = await this.prisma.notificationPreference.findFirst({
            where: { userId, orgId: orgId || null },
        });

        if (!preferences) {
            preferences = await this.prisma.notificationPreference.create({
                data: {
                    userId,
                    orgId: orgId || undefined, // Change null to undefined
                },
            });
        }

        return preferences;
    }

    // Also fix the updatePreferences method:
    async updatePreferences(userId: string, orgId: string | null, data: any) {
        return this.prisma.notificationPreference.upsert({
            where: {
                userId_orgId: {
                    userId,
                    orgId: orgId || '', // Use empty string instead of 'system'
                },
            },
            update: data,
            create: {
                userId,
                orgId: orgId || null,
                ...data,
            },
        });
    }

    // ============================================
    // SSE STREAM
    // ============================================

    streamUserNotifications(userId: string): Observable<any> {
        return new Observable((subscriber: Observer<any>) => {
            this.getUserNotifications(userId, undefined, { status: 'UNREAD', limit: 1 }).then(({ unreadCount }) => {
                subscriber.next({ data: JSON.stringify({ type: 'unread_count', count: unreadCount }) });
            });

            const handler = (notification: any) => {
                subscriber.next({ data: JSON.stringify({ type: 'notification', data: notification }) });
            };

            this.eventEmitter.on(`notification.${userId}`, handler);

            return () => {
                this.eventEmitter.off(`notification.${userId}`, handler);
            };
        });
    }

    // ============================================
    // PRIVATE METHODS
    // ============================================

    private async getUserEmail(userId: string): Promise<string | null> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, firstName: true, lastName: true },
        });
        return user?.email || null;
    }

    private shouldSendInApp(type: string, preferences: any, channel: string): boolean {
        if (channel === 'EMAIL_ONLY') return false;
        if (!preferences.inAppNotifications) return false;

        const typeKey = `inAppOn${this.capitalize(type)}`;
        if (preferences[typeKey] !== undefined) {
            return preferences[typeKey];
        }

        return true;
    }

    private shouldSendEmail(type: string, preferences: any, channel: string): boolean {
        if (channel === 'IN_APP_ONLY') return false;
        if (!preferences.emailNotifications) return false;
        if (preferences.emailDigest !== 'INSTANT') return false;

        const typeKey = `emailOn${this.capitalize(type)}`;
        if (preferences[typeKey] !== undefined) {
            return preferences[typeKey];
        }

        const importantTypes = ['MENTION', 'REPLY', 'ANNOUNCEMENT', 'COURSE_UPDATE'];
        return importantTypes.includes(type);
    }

    private async queueEmail(notificationId: string | null, userId: string, title: string, message: string, meta?: any) {
        const email = await this.getUserEmail(userId);
        if (!email) return;

        this.emailQueue.push({
            notificationId,
            userId,
            email,
            title,
            message,
            meta,
        });

        if (!this.isProcessingQueue) {
            this.processEmailQueue();
        }
    }

    private async sendEmailOnly(userId: string, title: string, message: string, meta?: any) {
        const email = await this.getUserEmail(userId);
        if (!email) return;

        try {
            await this.mailService.sendGenericEmail(email, {
                subject: title,
                body: this.formatEmailBody(message, meta),
            });
            this.logger.log(`📧 Email sent to ${email}: ${title}`);
        } catch (error: any) {
            this.logger.error(`Failed to send email to ${email}:`, error.message);
        }
    }

    private async processEmailQueue() {
        if (this.isProcessingQueue) return;
        this.isProcessingQueue = true;

        while (this.emailQueue.length > 0) {
            const batch = this.emailQueue.splice(0, 10);

            await Promise.allSettled(
                batch.map(async (item) => {
                    try {
                        await this.mailService.sendGenericEmail(item.email, {
                            subject: item.title,
                            body: this.formatEmailBody(item.message, item.meta),
                        });

                        if (item.notificationId) {
                            await this.prisma.notification.update({
                                where: { id: item.notificationId },
                                data: { emailSent: true, sentAt: new Date() },
                            });
                        }

                        this.logger.log(`📧 Email sent to ${item.email}: ${item.title}`);
                    } catch (error: any) {
                        this.logger.error(`Failed to send email to ${item.email}:`, error.message);

                        if (item.notificationId) {
                            await this.prisma.notification.update({
                                where: { id: item.notificationId },
                                data: { emailError: error.message },
                            });
                        }
                    }
                })
            );
        }

        this.isProcessingQueue = false;
    }

    private formatEmailBody(message: string, meta?: any): string {
        return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="color: white; margin: 0;">KrossCheck</h1>
        </div>
        <div style="background: white; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
          ${meta?.userName ? `<p>Hello <strong>${meta.userName}</strong>,</p>` : ''}
          <p>${message}</p>
          ${meta?.actionUrl ? `<div style="text-align: center; margin-top: 25px;">
            <a href="${meta.actionUrl}" style="background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">${meta.actionText || 'View Details'}</a>
          </div>` : ''}
          <hr style="margin: 25px 0; border-color: #e0e0e0;">
          <p style="font-size: 12px; color: #666; text-align: center;">
            You're receiving this because you have email notifications enabled.<br>
            <a href="${process.env.FRONTEND_URL}/settings/notifications">Manage preferences</a>
          </p>
        </div>
      </div>
    `;
    }

    private capitalize(str: string): string {
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    // Check if user has global notification permission - uses your permission system
    private async hasGlobalNotificationPermission(userId: string): Promise<boolean> {
        // Check if user has the permission via their role
        const permission = await this.prisma.rolePermission.findFirst({
            where: {
                role: {
                    memberships: {
                        some: {
                            userId,
                            status: 'ACTIVE',
                        },
                    },
                },
                permission: {
                    name: 'notification:send_global',
                },
            },
        });

        return !!permission;
    }
}