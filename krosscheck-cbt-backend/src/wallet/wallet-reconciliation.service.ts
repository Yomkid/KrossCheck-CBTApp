// wallet-reconciliation.service.ts (FIXED)
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaystackService } from './payment-gateways/paystack.service';
import { WalletService } from './wallet.service';
import { TransactionCategory, TransactionStatus, TransactionType } from '@prisma/client';
import {
  ReconciliationResult,
  BulkReconciliationResponse,
  ReconciliationReportResponse,
  ReconciledTransactionDetail
} from './types/wallet-reconciliation.types';

@Injectable()
export class WalletReconciliationService {
  private readonly logger = new Logger(WalletReconciliationService.name);

  constructor(
    private prisma: PrismaService,
    private paystack: PaystackService,
    private walletService: WalletService,
  ) { }

  /**
   * Verify a single payment with Paystack and credit wallet if needed
   * ONLY processes wallet_funding transactions
   */
  async reconcileSinglePayment(reference: string): Promise<ReconciliationResult> {
    try {
      this.logger.log(`🔍 Reconciling payment: ${reference}`);

      /* =========================
         1) Verify with Paystack
      ========================== */
      const verify = await this.paystack.verifyTransaction(reference);

      if (!verify || verify.status !== true) {
        return {
          reference,
          status: 'payment_failed',
          message: 'Unable to verify transaction with Paystack',
        };
      }

      const data = verify.data;

      if (data.status !== 'success') {
        return {
          reference,
          status: 'payment_failed',
          message: `Payment status is ${data.status}`,
        };
      }

      /* =========================
         2) Validate metadata
      ========================== */
      const meta = data.metadata || {};
      const userId = meta.userId;
      const txType = meta.type;

      if (!userId || txType !== 'wallet_funding') {
        return {
          reference,
          status: 'not_wallet_funding',
          message: 'Transaction is not wallet funding',
        };
      }

      const amount = Number(data.amount) / 100; // kobo → naira

      /* =========================
         3) Fetch wallet
      ========================== */
      const wallet = await this.prisma.wallet.findUnique({
        where: { userId },
        include: { user: true },
      });

      if (!wallet) {
        return {
          reference,
          status: 'not_found',
          message: 'User wallet not found',
        };
      }

      /* =========================
         4) Ledger truth check
      ========================== */
      const existingTx = await this.prisma.walletTransaction.findFirst({
        where: {
          reference,
          category: TransactionCategory.WALLET_FUNDING,
          type: TransactionType.CREDIT,
        },
        orderBy: { createdAt: 'desc' },
      });

      /* =========================
         5) Already processed (REAL CREDIT)
      ========================== */
      if (
        existingTx &&
        existingTx.status === TransactionStatus.PAID &&
        existingTx.balanceAfter.gt(existingTx.balanceBefore)
      ) {
        return {
          reference,
          status: 'already_processed',
          amount: existingTx.amount.toNumber(),
          message: 'Wallet already credited',
          userId,
          userEmail: wallet.user.email,
        };
      }

      /* =========================
         6) Ghost transaction recovery
         (exists but no real balance credit)
      ========================== */
      if (existingTx) {
        this.logger.warn(
          `⚠️ Ghost transaction detected: ${reference} → recovering wallet`,
        );
      }

      /* =========================
         7) Credit wallet (idempotent)
      ========================== */
      const creditRef = existingTx
        ? `${reference}-recovery`
        : reference;

      await this.walletService.credit({
        userId,
        amount,
        reference: creditRef,
        category: TransactionCategory.WALLET_FUNDING,
        narration: existingTx
          ? 'Wallet funding recovery (ghost transaction)'
          : 'Wallet funding (reconciled)',
        meta: {
          paystackReference: reference,
          reconciliation: true,
          reconciledAt: new Date().toISOString(),
          paystackData: {
            id: data.id,
            channel: data.channel,
            paidAt: data.paid_at,
            gatewayResponse: data.gateway_response,
          },
        },
      });

      return {
        reference,
        status: 'credited',
        amount,
        message: existingTx
          ? 'Wallet recovered and credited'
          : 'Wallet credited successfully',
        userId,
        userEmail: wallet.user.email,
      };

    } catch (error) {
      this.logger.error(
        `❌ Reconciliation error for ${reference}`,
        error?.stack || error,
      );

      return {
        reference,
        status: 'payment_failed',
        message: error?.message || 'Internal reconciliation error',
      };
    }
  }


  /**
   * Bulk reconciliation for a date range
   * ONLY processes wallet_funding transactions from Paystack
   */
  async reconcileByDateRange(fromDate: Date, toDate: Date): Promise<BulkReconciliationResponse> {
    this.logger.log(`Starting bulk reconciliation from ${fromDate} to ${toDate}`);

    const results: ReconciliationResult[] = [];
    let totalAmountCredited = 0;

    try {
      // Get all successful Paystack transactions in the date range
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const paystackResponse = await this.paystack.listTransactions({
          from: fromDate.toISOString(),
          to: toDate.toISOString(),
          status: 'success',
          perPage: 100,
          page,
        });

        if (!paystackResponse.data || paystackResponse.data.length === 0) {
          hasMore = false;
          break;
        }

        // ✅ Filter ONLY wallet_funding transactions
        const walletFundingTxns = paystackResponse.data.filter(
          (txn: any) => txn.metadata?.type === 'wallet_funding'
        );

        this.logger.log(`Page ${page}: Found ${walletFundingTxns.length} wallet funding transactions out of ${paystackResponse.data.length} total`);

        // Process each wallet funding transaction
        for (const txn of walletFundingTxns) {
          try {
            const result = await this.reconcileSinglePayment(txn.reference);
            results.push(result);

            if (result.status === 'credited' && result.amount) {
              totalAmountCredited += result.amount;
            }

            // Add a small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 100));
          } catch (error) {
            this.logger.error(`Error processing ${txn.reference}:`, error.message);
            results.push({
              reference: txn.reference,
              status: 'payment_failed',
              message: `Error: ${error.message}`,
            });
          }
        }

        // Check if there are more pages
        if (paystackResponse.meta && paystackResponse.meta.pageCount > page) {
          page++;
        } else {
          hasMore = false;
        }
      }

      // Generate summary
      const summary = {
        total: results.length,
        credited: results.filter(r => r.status === 'credited').length,
        alreadyProcessed: results.filter(r => r.status === 'already_processed').length,
        failed: results.filter(r => r.status === 'payment_failed' || r.status === 'not_found').length,
        notWalletFunding: results.filter(r => r.status === 'not_wallet_funding').length,
        totalAmountCredited,
      };

      this.logger.log(`Bulk reconciliation completed: ${JSON.stringify(summary)}`);

      return { results, summary };

    } catch (error) {
      this.logger.error('Error in bulk reconciliation:', error);
      throw error;
    }
  }

  /**
   * Get reconciliation report for admin
   */
  async getReconciliationReport(fromDate?: Date, toDate?: Date): Promise<ReconciliationReportResponse> {
    const whereClause: any = {
      category: TransactionCategory.WALLET_FUNDING,
    };

    if (fromDate || toDate) {
      whereClause.createdAt = {};
      if (fromDate) whereClause.createdAt.gte = fromDate;
      if (toDate) whereClause.createdAt.lte = toDate;
    }

    const [totalTransactions, totalAmount, reconciledTransactions, reconciledAmount] = await Promise.all([
      // Total wallet funding transactions
      this.prisma.walletTransaction.count({
        where: whereClause,
      }),

      // Total amount funded
      this.prisma.walletTransaction.aggregate({
        where: whereClause,
        _sum: { amount: true },
      }),

      // Reconciled transactions (where meta contains reconciled: true)
      this.prisma.walletTransaction.count({
        where: {
          ...whereClause,
          meta: {
            path: ['reconciled'],
            equals: true,
          },
        },
      }),

      // Total reconciled amount
      this.prisma.walletTransaction.aggregate({
        where: {
          ...whereClause,
          meta: {
            path: ['reconciled'],
            equals: true,
          },
        },
        _sum: { amount: true },
      }),
    ]);

    return {
      totalTransactions,
      totalAmount: totalAmount._sum.amount?.toNumber() || 0,
      normalTransactions: totalTransactions - reconciledTransactions,
      normalAmount: (totalAmount._sum.amount?.toNumber() || 0) - (reconciledAmount._sum.amount?.toNumber() || 0),
      reconciledTransactions,
      reconciledAmount: reconciledAmount._sum.amount?.toNumber() || 0,
      dateRange: {
        from: fromDate?.toISOString(),
        to: toDate?.toISOString(),
      },
    };
  }

  /**
   * Get details of all reconciled transactions
   */
  async getReconciledTransactions(limit: number = 50, skip: number = 0): Promise<ReconciledTransactionDetail[]> {
    const transactions = await this.prisma.walletTransaction.findMany({
      where: {
        category: TransactionCategory.WALLET_FUNDING,
        meta: {
          path: ['reconciled'],
          equals: true,
        },
      },
      include: {
        wallet: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    });

    return transactions.map(txn => ({
      id: txn.id,
      reference: txn.reference,
      amount: txn.amount.toNumber(),
      userId: txn.wallet.userId,
      userEmail: txn.wallet.user.email,
      userName: `${txn.wallet.user.firstName || ''} ${txn.wallet.user.lastName || ''}`.trim(),
      reconciledAt: (txn.meta as any)?.reconciledAt,
      paidAt: (txn.meta as any)?.paidAt,
      channel: (txn.meta as any)?.channel,
      createdAt: txn.createdAt,
    }));
  }
}