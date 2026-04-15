// src/audit-logs/audit-logs.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';

const logger = new Logger('AuditLogsService');

export interface AuditLogOptions {
  orgId?: string | null;
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  entityName?: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  // notify: true = notify single user if userId present; if orgId present, broadcast to org
  notify?: boolean;
  notificationType?: string; // SYSTEM, EXAM, CONTENT...
  notificationTitle?: string;
  notificationMessage?: string;
  // mail: true = email user if userId present; if orgId present, email org members
  mail?: boolean;
}

@Injectable()
export class AuditLogsService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private notifications: NotificationsService,
  ) {}

  /**
   * Create an audit log and optionally notify/email user(s).
   * This function NEVER fails the main flow if notify/mail fails (errors logged).
   */
  async log(options: AuditLogOptions) {
    // 1) Persist log
    const log = await this.prisma.auditLog.create({
      data: {
        orgId: options.orgId ?? null,
        userId: options.userId ?? null,
        action: options.action,
        entityType: options.entityType,
        entityId: options.entityId ?? null,
        metadata: options.metadata ?? {},
        ipAddress: options.ipAddress ?? null,
        userAgent: options.userAgent ?? null,
      },
    });

    // Prepare notification content
    const title = options.notificationTitle ?? `Action: ${options.action}`;
    const message =
      options.notificationMessage ??
      `You performed a ${options.action} on ${options.entityType}${
        options.entityName ? ` (${options.entityName})` : ''
      }`;
    const meta = options.metadata ?? {
      entityType: options.entityType,
      entityId: options.entityId,
      action: options.action,
    };

    // 2) Notifications
    if (options.notify) {
      try {
        if (options.userId) {
          // Single user
          await this.notifications.send({
            userId: options.userId,
            orgId: options.orgId ?? undefined,
            type: options.notificationType ?? 'SYSTEM',
            title,
            message,
            meta,
          });
        } else if (options.orgId) {
          // Broadcast to all active members of org
          const members = await this.prisma.membership.findMany({
            where: { orgId: options.orgId, status: 'ACTIVE' },
            select: { userId: true },
          });
          for (const m of members) {
            try {
              await this.notifications.send({
                userId: m.userId,
                orgId: options.orgId,
                type: options.notificationType ?? 'SYSTEM',
                title,
                message,
                meta,
              });
            } catch (err) {
              logger.error(`Failed to send notification to ${m.userId}`, err);
            }
          }
        } else {
          // No userId or orgId: could optionally create system-wide notification (skip for now)
          logger.warn('notify=true but no userId or orgId provided; skipping notifications');
        }
      } catch (err) {
        logger.error('Failed sending notifications', err);
      }
    }

    // 3) Emails
    if (options.mail) {
      try {
        if (options.userId) {
          const user = await this.prisma.user.findUnique({ where: { id: options.userId } });
          if (user?.email) {
            await this.mail.sendGenericEmail(user.email, {
              subject: title,
              body: message,
            });
          }
        } else if (options.orgId) {
          // Email all active org members
          const members = await this.prisma.membership.findMany({
            where: { orgId: options.orgId, status: 'ACTIVE' },
            select: { userId: true },
          });
          for (const m of members) {
            try {
              const user = await this.prisma.user.findUnique({ where: { id: m.userId } });
              if (user?.email) {
                await this.mail.sendGenericEmail(user.email, {
                  subject: title,
                  body: message,
                });
              }
            } catch (err) {
              logger.error(`Failed sending email to member ${m.userId}`, err);
            }
          }
        } else {
          logger.warn('mail=true but no userId or orgId provided; skipping emails');
        }
      } catch (err) {
        logger.error('Failed sending emails', err);
      }
    }

    return log;
  }

  async findAll(limit = 100) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
