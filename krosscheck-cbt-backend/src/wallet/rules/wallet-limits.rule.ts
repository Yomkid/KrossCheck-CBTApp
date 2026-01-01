// wallet/rules/wallet-limits.rule.ts
import { Injectable, BadRequestException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { WalletQueryService } from '../wallet-query.service';

@Injectable()
export class WalletLimitsRule {
  constructor(private walletQuery: WalletQueryService) {}

  async checkTransactionLimits(userId: string, amount: number) {
    const wallet = await this.walletQuery.getWalletByUserId(userId);
    const amountDecimal = new Prisma.Decimal(amount);

    const potentialBalance = wallet.balance.plus(amountDecimal);
    if (potentialBalance.greaterThan(wallet.maxBalance)) {
      throw new BadRequestException('Wallet balance limit exceeded');
    }

    if (amountDecimal.greaterThan(wallet.maxTransaction)) {
      throw new BadRequestException('Transaction limit exceeded');
    }

    const todayDebit = await this.walletQuery.getTodayDebit(userId);
    const potentialDaily = todayDebit.plus(amountDecimal);
    if (potentialDaily.greaterThan(wallet.dailyLimit)) {
      throw new BadRequestException('Daily spending limit exceeded');
    }

    return true;
  }
}
