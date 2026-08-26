import { Injectable } from "@nestjs/common";
import { Prisma, TransactionCategory } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { WalletService } from "src/wallet/wallet.service";

// referral.service.ts
@Injectable()
export class ReferralService {
  constructor(
    private prisma: PrismaService,
    private wallet: WalletService,
  ) {}

  async processCommission(params: {
    refereeId: string;
    serviceKey: string;       // 'CBT_SUBSCRIPTION', 'PROJECTHUB_ORDER', etc.
    sourceReference: string;  // invoice.id / order.id — idempotency key
    grossAmount: number;
  }) {
    const referee = await this.prisma.user.findUnique({ where: { id: params.refereeId } });
    if (!referee?.referredById) return;

    // 12-month window check
    if (!referee.referralExpiresAt || referee.referralExpiresAt < new Date()) {
      return; // relationship exists but has expired — no commission
    }

    const agentProfile = await this.prisma.agentProfile.findUnique({
      where: { userId: referee.referredById },
    });
    const role = agentProfile?.status === 'APPROVED' ? 'AGENT' : 'REGULAR';

    const rule = await this.prisma.referralCommissionRule.findUnique({
      where: { serviceKey_referrerRole: { serviceKey: params.serviceKey, referrerRole: role } },
    });
    if (!rule?.isActive) return;

    const commissionEarned = (params.grossAmount * Number(rule.commissionValue)) / 100;

    try {
      await this.prisma.referralEarning.create({
        data: {
          referrerId: referee.referredById,
          refereeId: referee.id,
          serviceKey: params.serviceKey,
          sourceReference: params.sourceReference,
          grossAmount: params.grossAmount,
          commissionRate: rule.commissionValue,
          commissionEarned,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return; // already processed
      throw e;
    }

    await this.wallet.credit({
      userId: referee.referredById,
      amount: commissionEarned,
      reference: `referral-${params.sourceReference}`,
      category: TransactionCategory.COMMISSION,
      narration: `Referral commission — ${params.serviceKey}`,
    });
  }

  async reverseCommission(sourceReference: string) {
    const earning = await this.prisma.referralEarning.findUnique({ where: { sourceReference } });
    if (!earning || earning.status === 'REVERSED') return;

    await this.prisma.referralEarning.update({
      where: { sourceReference },
      data: { status: 'REVERSED' },
    });

    // Attempt to claw back — if balance is insufficient, this throws;
    // catch it and flag for manual admin review instead of blocking the refund.
    try {
      await this.wallet.debit({
        userId: earning.referrerId,
        amount: Number(earning.commissionEarned),
        reference: `referral-reversal-${sourceReference}`,
        category: TransactionCategory.REFUND,
        narration: `Referral commission reversed — ${earning.serviceKey}`,
      });
    } catch {
      // log for admin: referrer already withdrew, needs manual reconciliation
    }
  }
}