// src/billing/subscriptions/subscriptions.cron.ts
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class SubscriptionCron {
  constructor(private prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async expireOldSubscriptions() {
    await this.prisma.subscription.updateMany({
      where: { endDate: { lt: new Date() }, status: 'ACTIVE' },
      data: { status: 'EXPIRED' },
    });
  }
}
