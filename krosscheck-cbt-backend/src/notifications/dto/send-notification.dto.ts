// src/notifications/dto/send-notification.dto.ts
export class SendNotificationDto {
  userId: string
  orgId?: string
  type: string
  title: string
  message: string
  meta?: Record<string, any>
}
