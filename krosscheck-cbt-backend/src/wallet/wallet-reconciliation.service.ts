// wallet-reconciliation.service.ts (FIXED)
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaystackService } from './payment-gateways/paystack.service';
import { WalletService } from './wallet.service';
import { TransactionCategory } from '@prisma/client';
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
  ) {}

  /**
   * Verify a single payment with Paystack and credit wallet if needed
   * ONLY processes wallet_funding transactions
   */
  async reconcileSinglePayment(reference: string): Promise<ReconciliationResult> {
    this.logger.log(`Starting reconciliation for reference: ${reference}`);

    try {
      // 1. ✅ FIRST: Verify payment with Paystack (source of truth)
      const paystackResponse = await this.paystack.verifyTransaction(reference);

      if (!paystackResponse) {
        return {
          reference,
          status: 'not_found',
          message: 'Transaction not found on Paystack',
        };
      }

      if (paystackResponse.status !== 'success' || !paystackResponse.data) {
        return {
          reference,
          status: 'payment_failed',
          message: 'Payment verification failed or payment was not successful on Paystack',
        };
      }

      const { data } = paystackResponse;

      // 2. ✅ Check if this is a wallet funding transaction
      const metadata = data.metadata;

      if (!metadata || metadata.type !== 'wallet_funding') {
        this.logger.warn(`Transaction ${reference} is not a wallet funding transaction. Type: ${metadata?.type}`);
        return {
          reference,
          status: 'not_wallet_funding',
          message: `This is not a wallet funding transaction. Type: ${metadata?.type || 'unknown'}`,
        };
      }

      // 3. Extract payment details
      const amount = data.amount / 100; // Paystack amount is in kobo
      const userId = metadata.userId;

      if (!userId) {
        return {
          reference,
          status: 'not_found',
          message: 'User ID not found in payment metadata',
        };
      }

      // 4. Verify user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, firstName: true, lastName: true },
      });

      if (!user) {
        return {
          reference,
          status: 'not_found',
          message: `User with ID ${userId} not found`,
        };
      }

      // 5. ✅ NOW check if wallet transaction already exists (AFTER confirming Paystack says it's successful)
      const existingTransaction = await this.prisma.walletTransaction.findUnique({
        where: { reference },
        include: { wallet: { include: { user: true } } },
      });

      if (existingTransaction) {
        // Transaction exists - check if it was a successful credit
        this.logger.log(`Transaction ${reference} already exists in database with amount ${existingTransaction.amount}`);
        
        return {
          reference,
          status: 'already_processed',
          amount: existingTransaction.amount.toNumber(),
          message: 'Transaction already processed in wallet',
          userId: existingTransaction.wallet.userId,
          userEmail: existingTransaction.wallet.user.email,
        };
      }

      // 6. ✅ Transaction successful on Paystack but NOT in our database - Credit the wallet
      this.logger.log(`💰 Paystack says SUCCESSFUL but NOT in our DB - Crediting wallet for ${reference}`);
      
      await this.walletService.credit({
        userId,
        amount,
        reference,
        category: TransactionCategory.WALLET_FUNDING,
        narration: 'Wallet funding via Paystack (Manual Reconciliation)',
        meta: {
          paystackReference: data.reference,
          paidAt: data.paid_at,
          channel: data.channel,
          reconciled: true,
          reconciledAt: new Date().toISOString(),
          originalMetadata: metadata,
          paystackData: data,
        },
      });

      this.logger.log(`✅ Successfully credited ${amount} NGN to user ${userId} (${user.email}) for reference ${reference}`);

      return {
        reference,
        status: 'credited',
        amount,
        message: `Successfully credited ${amount} NGN to wallet`,
        userId: user.id,
        userEmail: user.email,
      };

    } catch (error) {
      this.logger.error(`Error reconciling payment ${reference}:`, error.message);
      
      // Return a failed status instead of throwing - allows bulk reconciliation to continue
      return {
        reference,
        status: 'payment_failed',
        message: `Error during reconciliation: ${error.message}`,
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