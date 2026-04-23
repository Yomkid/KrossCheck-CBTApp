// src/notifications/dto/send-notification.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsArray, IsBoolean, IsObject } from 'class-validator';

export enum NotificationType {
  COURSE_UPDATE = 'COURSE_UPDATE',
  MENTION = 'MENTION',
  REPLY = 'REPLY',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
  PROMOTION = 'PROMOTION',
  SYSTEM = 'SYSTEM',
  ENROLLMENT = 'ENROLLMENT',
  COMPLETION = 'COMPLETION',
  CERTIFICATE = 'CERTIFICATE',
}

export enum NotificationChannel {
  IN_APP_ONLY = 'IN_APP_ONLY',
  EMAIL_ONLY = 'EMAIL_ONLY',
  BOTH = 'BOTH',
}

export class SendNotificationDto {
  @ApiProperty()
  @IsString()
  userId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  orgId?: string;

  @ApiProperty({ enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  message: string;

  @ApiPropertyOptional({ enum: NotificationChannel, default: NotificationChannel.BOTH })
  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel = NotificationChannel.BOTH;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  meta?: Record<string, any>;
}

export class BulkNotificationDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  userIds: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  orgId?: string;

  @ApiProperty({ enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  message: string;

  @ApiPropertyOptional({ enum: NotificationChannel, default: NotificationChannel.BOTH })
  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel = NotificationChannel.BOTH;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  meta?: Record<string, any>;
}

export class UpdatePreferencesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailNotifications?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  emailDigest?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailOnCourseUpdate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailOnMention?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailOnReply?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailOnAnnouncement?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  inAppNotifications?: boolean;
}