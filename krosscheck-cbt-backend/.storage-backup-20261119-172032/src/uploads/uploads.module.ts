// uploads.module.ts
import { Module } from '@nestjs/common';
import { UploadsService } from './uploads.service';
import { UploadsController } from './uploads.controller';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [MailModule],
  controllers: [UploadsController],
  providers: [
    UploadsService,
    PrismaService,
    AuditLogsService,
    NotificationsService,
  ],
  exports: [UploadsService], // 👈 make it available to other modules
})
export class UploadsModule {}

