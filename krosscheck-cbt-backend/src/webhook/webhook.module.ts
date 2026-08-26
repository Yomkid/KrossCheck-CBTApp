import { Module } from '@nestjs/common';
import { UnifiedWebhookController } from './webhook.controller';
import { WalletModule } from '../wallet/wallet.module';
import { PaymentsModule } from '../billing/payments/payments.module';
import { ServicesModule } from '../multiservice/services.module';
import { CoursesModule } from '../elearning/courses/courses.module';
import { ProjecthubModule } from '../projecthub/projecthub.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ReferralModule } from '../referral/referral.module';

@Module({
  imports: [
    WalletModule,
    PaymentsModule,
    ReferralModule,
    ServicesModule,
    CoursesModule,
    ProjecthubModule,
    PrismaModule,
  ],
  controllers: [UnifiedWebhookController],
})
export class WebhookModule {}
