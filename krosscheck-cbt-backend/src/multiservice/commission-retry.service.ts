// src/multiservice/commission-retry.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { TransactionCategory } from '@prisma/client';

@Injectable()
export class CommissionRetryService {
  private readonly logger = new Logger(CommissionRetryService.name);

  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
  ) {}

  /**
   * Retry pending commissions every hour
   */
  @Cron(CronExpression.EVERY_HOUR)
  async retryPendingCommissions() {
    this.logger.log('🔄 Starting pending commissions retry...');

    const pendingCommissions = await this.prisma.pendingCommission.findMany({
      where: {
        status: 'PENDING',
        retryCount: { lt: 10 }, // Max 10 retries
      },
      take: 50, // Process 50 at a time
      orderBy: { createdAt: 'asc' },
    });

    if (pendingCommissions.length === 0) {
      this.logger.log('✅ No pending commissions to retry');
      return;
    }

    this.logger.log(`📝 Found ${pendingCommissions.length} pending commissions`);

    for (const commission of pendingCommissions) {
      try {
        await this.retryCommission(commission);
      } catch (error) {
        this.logger.error(
          `Failed to retry commission ${commission.reference}: ${error.message}`
        );
      }
    }

    this.logger.log('✅ Pending commissions retry completed');
  }

  private async retryCommission(commission: any) {
    // Update retry count
    await this.prisma.pendingCommission.update({
      where: { id: commission.id },
      data: {
        retryCount: commission.retryCount + 1,
        lastRetryAt: new Date(),
      },
    });

    // Check if wallet is now available
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId: commission.userId },
    });

    if (!wallet) {
      this.logger.warn(`Wallet still not found for ${commission.userId}`);
      return;
    }

    if (wallet.status === 'SUSPENDED') {
      this.logger.warn(`Wallet still suspended for ${commission.userId}`);
      return;
    }

    // ✅ Wallet is now active - credit commission
    try {
      await this.walletService.credit({
        userId: commission.userId,
        amount: Number(commission.amount),
        reference: commission.reference,
        category: TransactionCategory.COMMISSION,
        narration: `${commission.service} - Retry commission`,
        meta: {
          originalTxRef: commission.originalTxRef,
          retriedAt: new Date(),
          retryCount: commission.retryCount,
        },
      });

      // Mark as completed
      await this.prisma.pendingCommission.update({
        where: { id: commission.id },
        data: { status: 'COMPLETED' },
      });

      this.logger.log(
        `✅ Successfully credited pending commission: ${commission.reference}`
      );

    } catch (error) {
      this.logger.error(
        `Failed to credit commission ${commission.reference}: ${error.message}`
      );

      // If retries exhausted, mark as failed
      if (commission.retryCount >= 9) {
        await this.prisma.pendingCommission.update({
          where: { id: commission.id },
          data: { status: 'FAILED' },
        });
        
        this.logger.error(
          `❌ Commission ${commission.reference} marked as FAILED after 10 retries`
        );
      }
    }
  }
}