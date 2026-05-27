// src/unifiednotification/notifications.service.ts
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

  async sendBulk(data: BulkNotificationDto, senderId?: string) {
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

  async sendToOrganization(orgId: string, data: Omit<SendNotificationDto, 'userId' | 'orgId'>, senderId: string) {
    // Get all active members of the organization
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
    }, senderId);
  }

  async sendToAllUsers(data: Omit<SendNotificationDto, 'userId' | 'orgId'>, senderId: string) {
    // Get all active users (excluding placeholder emails)
    const users = await this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        NOT: { email: { endsWith: '@placeholder.internal' } }
      },
      select: { id: true, email: true },
    });

    const userIds = users.map(u => u.id);

    return this.sendBulk({
      ...data,
      userIds,
    }, senderId);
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

  async getUserPreferences(userId: string, orgId?: string) {
    let preferences = await this.prisma.notificationPreference.findFirst({
      where: { userId, orgId: orgId || null },
    });

    if (!preferences) {
      preferences = await this.prisma.notificationPreference.create({
        data: {
          userId,
          orgId: orgId || null,
        },
      });
    }

    return preferences;
  }

  async updatePreferences(userId: string, orgId: string | null, data: any) {
    return this.prisma.notificationPreference.upsert({
      where: {
        userId_orgId: {
          userId,
          orgId: orgId || '',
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

  // In notifications.service.ts

  // src/unifiednotification/notifications.service.ts

  private formatEmailBody(message: string, meta?: any): string {
  // Helper to convert plain text with list markers to proper HTML
  const plainTextToHtml = (text: string): string => {
    const lines = text.split('\n')
    let html = ''
    let inList = false
    let listType = '' // 'ul' or 'ol'
    let listItems: string[] = []

    const closeList = () => {
      if (inList && listItems.length > 0) {
        const tag = listType === 'ol' ? 'ol' : 'ul'
        const listStyle = listType === 'ol' 
          ? 'padding-left: 24px; margin-bottom: 16px; list-style-type: decimal;'
          : 'padding-left: 24px; margin-bottom: 16px; list-style-type: disc;'
        html += `<${tag} style="${listStyle}">${listItems.join('')}</${tag}>`
        listItems = []
        inList = false
        listType = ''
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim()
      
      // Empty line — close any open list
      if (!trimmed) {
        closeList()
        html += '<br>'
        continue
      }

      // Ordered list: "1. Text" or "1) Text"
      const orderedMatch = trimmed.match(/^(\d+)[.)]\s+(.+)/)
      if (orderedMatch) {
        if (!inList || listType !== 'ol') {
          closeList()
          listType = 'ol'
          inList = true
        }
        listItems.push(`<li style="margin-bottom: 6px; font-size: 15px; line-height: 1.6; color: #333;">${orderedMatch[2]}</li>`)
        continue
      }

      // Unordered list: "• Text" or "- Text" or "* Text"
      const unorderedMatch = trimmed.match(/^[•\-*]\s+(.+)/)
      if (unorderedMatch) {
        if (!inList || listType !== 'ul') {
          closeList()
          listType = 'ul'
          inList = true
        }
        listItems.push(`<li style="margin-bottom: 6px; font-size: 15px; line-height: 1.6; color: #333;">${unorderedMatch[1]}</li>`)
        continue
      }

      // Regular paragraph — close any open list first
      closeList()
      
      // Handle bold markers **text**
      const withBold = trimmed.replace(/\*\*(.*?)\*\*/g, '<strong style="color: #1a1a2e;">$1</strong>')
      html += `<p style="margin-bottom: 12px; font-size: 15px; line-height: 1.6; color: #333;">${withBold}</p>`
    }

    // Close any remaining open list
    closeList()

    return html
  }

  // Use HTML from meta if available, otherwise convert plain text
  const messageContent = meta?.messageHtml
    ? meta.messageHtml
    : plainTextToHtml(message)

  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f6f9;">
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
      
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%); padding: 30px; text-align: center;">
        <img src="https://krosscheckapp.com/assets/logos/logo-white.png" alt="KrossCheck" style="max-height: 40px; width: auto; margin: 0 auto 8px;">
        <p style="color: rgba(255,255,255,0.6); margin: 10px 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">${meta?.type || 'NOTIFICATION'}</p>
      </div>
      
      <!-- Body -->
      <div style="padding: 30px 30px 20px;">
        ${meta?.userName ? `
          <p style="color: #555; font-size: 15px; margin-bottom: 24px;">
            Hello <strong style="color: #1a1a2e;">${meta.userName}</strong>,
          </p>
        ` : ''}
        
        <div style="color: #333; line-height: 1.7;">
          ${messageContent}
        </div>
        
        ${meta?.actionUrl ? `
          <div style="text-align: center; margin-top: 30px; margin-bottom: 10px;">
            <a href="${meta.actionUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 14px 36px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(102,126,234,0.3);">
              ${meta.actionText || 'View Details'} →
            </a>
          </div>
        ` : ''}
        <p style="color: #555; font-size: 15px; margin-bottom: 24px;">
        Best regards,<br>
               <strong style="color: #1a1a2e;">Mayomi Odewaye</strong><br>
               CEO and Founder, KrossCheck
          </p>
      </div>

      <!-- Services Section -->
      <div style="background: #f8f9fc; padding: 24px 30px; border-top: 1px solid #eef0f5; border-bottom: 1px solid #eef0f5;">
        <p style="font-size: 13px; font-weight: 700; color: #1a1a2e; margin: 0 0 14px; text-transform: uppercase; letter-spacing: 1px;">Our Services</p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <a href="https://krosscheckapp.com/dashboard/sectors" style="display: block; padding: 10px 14px; background: #ffffff; border-radius: 8px; text-decoration: none; color: #333; font-size: 13px; border: 1px solid #eef0f5;">
            📝 <strong>CBT Exams</strong>
          </a>
          <a href="https://krosscheckapp.com/dashboard/simulators" style="display: block; padding: 10px 14px; background: #ffffff; border-radius: 8px; text-decoration: none; color: #333; font-size: 13px; border: 1px solid #eef0f5;">
            🖥️ <strong>Exam Simulator</strong>
          </a>
          <a href="https://krosscheckapp.com/dashboard/wallet" style="display: block; padding: 10px 14px; background: #ffffff; border-radius: 8px; text-decoration: none; color: #333; font-size: 13px; border: 1px solid #eef0f5;">
            💰 <strong>PeakPay Wallet</strong>
          </a>
          <a href="https://krosscheckapp.com/dashboard/crosscheck" style="display: block; padding: 10px 14px; background: #ffffff; border-radius: 8px; text-decoration: none; color: #333; font-size: 13px; border: 1px solid #eef0f5;">
            ✅ <strong>CrossCheck</strong>
          </a>
        </div>
        <p style="font-size: 11px; color: #999; margin: 12px 0 0; text-align: center;">
          Admission Eligibility Checker for Nigerian institutions
        </p>
      </div>

      <!-- Social Media -->
      <div style="padding: 20px 30px; text-align: center;">
        <p style="font-size: 12px; color: #999; margin: 0 0 12px;">Follow us on social media</p>
        <div style="display: flex; justify-content: center; gap: 16px;">
          <a href="https://x.com/krosscheckapp" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; background: #1a1a2e; border-radius: 50%; text-decoration: none;" title="X (Twitter)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </a>
          <a href="https://facebook.com/krosscheckapp" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; background: #1877f2; border-radius: 50%; text-decoration: none;" title="Facebook">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
          </a>
          <a href="https://instagram.com/krosscheckapp" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; background: linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); border-radius: 50%; text-decoration: none;" title="Instagram">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
            </svg>
          </a>
          <a href="https://tiktok.com/@krosscheckapp" style="display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; background: #000000; border-radius: 50%; text-decoration: none;" title="TikTok">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
            </svg>
          </a>
        </div>
      </div>

      <!-- Settings Link -->
      <div style="background: #f8f9fa; padding: 16px 30px; text-align: center; border-top: 1px solid #eee;">
        <p style="font-size: 11px; color: #aaa; margin: 0 0 8px;">
          You're receiving this because you have notifications enabled.
        </p>
        <a href="${process.env.FRONTEND_URL}/dashboard/notifications" style="font-size: 11px; color: #667eea; text-decoration: none;">
          Manage notification preferences
        </a>
      </div>
      
      <!-- Footer -->
      <div style="background: #1a1a2e; padding: 16px 30px; text-align: center;">
        <p style="font-size: 11px; color: rgba(255,255,255,0.5); margin: 0;">
          © ${new Date().getFullYear()} KrossCheck. All rights reserved.
        </p>
        <p style="font-size: 10px; color: rgba(255,255,255,0.3); margin: 4px 0 0;">
          Powered by <strong>LearnXa</strong>
        </p>
      </div>
    </div>
  </body>
  </html>
  `
}

  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }
}