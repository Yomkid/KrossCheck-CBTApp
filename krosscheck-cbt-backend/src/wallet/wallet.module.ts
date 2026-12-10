import { PermissionsGuard } from '../auth/guards/permissions.guard';
// wallet/wallet.module.ts
import { Module } from '@nestjs/common'
import { HttpModule } from '@nestjs/axios'  // ← ADD THIS
import { WalletService } from './wallet.service'
import { WalletController } from './wallet.controller'
import { PrismaService } from '../prisma/prisma.service'
import { WalletLimitsRule } from './rules/wallet-limits.rule'
import { FraudDetectionRule } from './rules/fraud-detection.rule'
import { WalletQueryService } from './wallet-query.service'
import { PaystackService } from './payment-gateways/paystack.service'
import { MailModule } from '../mail/mail.module'
import { WalletReconciliationService } from './wallet-reconciliation.service'
import { WalletReconciliationController } from './wallet-reconciliation.controller'
import { AdminWalletService } from './admin/admin-wallet.service'
import { AdminManualOperationsService } from './admin/admin-manual-operations.service'
import { AdminTransactionExportService } from './admin/admin-transaction-export.service'
import { AdminWalletController } from './admin/admin-wallet.controller'

@Module({
  imports: [
    MailModule,
    HttpModule,  // ← ADD THIS
  ],
  controllers: [
    WalletController,
    WalletReconciliationController,
    AdminWalletController,
  ],
  providers: [
    WalletService,
    PrismaService,
    WalletLimitsRule,
    WalletQueryService,
    FraudDetectionRule,
    PaystackService,
    WalletReconciliationService,
    AdminWalletService,
    AdminManualOperationsService,
    AdminTransactionExportService,
    PermissionsGuard,
  ],
  exports: [
    WalletService,
    WalletLimitsRule,
    WalletQueryService,
    FraudDetectionRule,
    PaystackService,
    WalletReconciliationService,  // ← OPTIONAL: Export if other modules need it
    AdminWalletService,           // ← OPTIONAL: Export if other modules need it
  ],
})
export class WalletModule {}