import {
  Controller,
  Sse,
  MessageEvent,
  Param,
} from '@nestjs/common'
import { Subject, filter, map } from 'rxjs'

@Controller('notifications')
export class NotificationsGateway {
  private notification$ = new Subject<any>()

  // 🔔 publish new notification to stream
  publish(notification: any) {
    this.notification$.next(notification)
  }

  // 📡 SSE stream for a specific user
  @Sse('stream/:userId')
  stream(@Param('userId') userId: string) {
    return this.notification$.pipe(
      filter((n) => n.userId === userId), // only for this user
      map((n) => ({ data: n } as MessageEvent)),
    )
  }
}
