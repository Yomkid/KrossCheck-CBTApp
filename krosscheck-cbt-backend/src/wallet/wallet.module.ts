// wallet/wallet.module.ts
import { Module } from '@nestjs/common'
import { WalletService } from './wallet.service'
import { WalletController } from './wallet.controller'
import { PrismaService } from '../prisma/prisma.service'
import { WalletLimitsRule } from './rules/wallet-limits.rule'
import { FraudDetectionRule } from './rules/fraud-detection.rule'
import { WalletQueryService } from './wallet-query.service'
import { PaystackService } from './payment-gateways/paystack.service'
import { MailModule } from 'src/mail/mail.module'


@Module({
  imports: [ MailModule],
  controllers: [WalletController],
  providers: [
    WalletService,
    PrismaService,
    WalletLimitsRule,
    WalletQueryService,
    FraudDetectionRule,
    PaystackService,
  ],
  exports: [
    WalletService,
    WalletLimitsRule,
    WalletQueryService,
    FraudDetectionRule,
    PaystackService,
  ],
})
export class WalletModule {}