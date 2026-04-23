// src/unifiednotification/notifications.module.ts
import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { NotificationsController, PublicNotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    MailModule,
    EventEmitterModule.forRoot(), // Add this to make EventEmitter available
  ],
  controllers: [NotificationsController, PublicNotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class UnifiedNotificationsModule {}