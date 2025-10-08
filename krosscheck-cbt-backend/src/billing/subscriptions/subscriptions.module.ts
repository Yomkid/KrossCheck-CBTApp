// src/billing/subscriptions/subscriptions.module.ts
import { Module } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';
import { SubscriptionsController } from './subscriptions.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { PaymentsModule } from '../payments/payments.module'; // <-- import this

@Module({
  imports: [PaymentsModule], // <-- add this line
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService, PrismaService],
})
export class SubscriptionsModule {}
