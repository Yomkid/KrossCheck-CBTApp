// wallet/rules/fraud-detection.rule.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { WalletQueryService } from '../wallet-query.service';

@Injectable()
export class FraudDetectionRule {
  constructor(private walletQuery: WalletQueryService) {}

  async checkRapidTransactions(userId: string) {
    const recentTx = await this.walletQuery.getRecentTransactions(userId, 5);
    if (recentTx.length >= 10) {
      await this.walletQuery.lockWallet(userId, 'SUSPICIOUS_ACTIVITY');
      throw new BadRequestException('Too many transactions in a short period');
    }
    return true;
  }

  async checkFailedAttempts(userId: string) {
    const failedTx = await this.walletQuery.getFailedTransactions(userId, 1);
    if (failedTx.length >= 3) {
      await this.walletQuery.lockWallet(userId, 'REPEATED_FAILURE');
      throw new BadRequestException('Multiple failed transactions detected');
    }
    return true;
  }
}
