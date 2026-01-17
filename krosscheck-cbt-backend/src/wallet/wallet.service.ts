// wallet.service.ts
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import {
  Prisma,
  TransactionCategory,
  TransactionStatus,
  WalletStatus,
} from '@prisma/client'
import { WalletLimitsRule } from './rules/wallet-limits.rule'
import { FraudDetectionRule } from './rules/fraud-detection.rule'
import { PaystackService } from './payment-gateways/paystack.service'
import { MailService } from 'src/mail/mail.service'


@Injectable()
export class WalletService {
  constructor(
    private prisma: PrismaService,
    private limitsRule: WalletLimitsRule,
    private fraudRule: FraudDetectionRule,
    private paystack: PaystackService,
    private mailService: MailService, // ✅ Add this
  ) { }

  /* =========================
     GET WALLET (SAFE)
  ========================== */

  async getWallet(userId: string) {
    let wallet = await this.prisma.wallet.findUnique({ where: { userId } })

    if (!wallet) {
      wallet = await this.prisma.wallet.create({
        data: {
          userId,
          balance: 0,
          maxBalance: 1000000,
          maxTransaction: 500000,
          dailyLimit: 200000,
        },
      })
    }

    return wallet
  }


  /* =========================
     INITIALIZE WALLET FUNDING
 ========================== */

  // async initializeWalletFunding(userId: string, amount: number) {
  //   const user = await this.prisma.user.findUnique({
  //     where: { id: userId },
  //   });

  //   if (!user) {
  //     throw new NotFoundException('User not found');
  //   }

  //   // Metadata for webhook routing
  //   const metadata = {
  //     type: 'wallet_funding',
  //     userId: user.id,
  //   };

  //   // Prepare payload for Paystack
  //   const payload = {
  //     email: user.email,
  //     amount: amount * 100, // Paystack uses kobo
  //     metadata,
  //     callback_url: `${process.env.FRONTEND_URL}/wallet/funding-complete`,
  //   };

  //   // Call Paystack
  //   const response = await this.paystack.initializeTransaction(payload);

  //   return {
  //     authorizationUrl: response.data.authorization_url,
  //     accessCode: response.data.access_code,
  //     reference: response.data.reference,
  //   };
  // }

  async initializeWalletFunding(
    userId: string,
    amount: number,
    callbackUrl: string,
  ) {
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(callbackUrl);
    } catch {
      throw new BadRequestException('Invalid callback URL');
    }

    // ✅ Strict origin check
    if (parsedUrl.origin !== process.env.FRONTEND_URL) {
      throw new BadRequestException('Untrusted callback origin');
    }

    // ✅ Optional but recommended path check
    const allowedPaths = ['/dashboard/wallet/funding-complete'];

    if (!allowedPaths.includes(parsedUrl.pathname)) {
      throw new BadRequestException('Invalid callback path');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const metadata = {
      type: 'wallet_funding',
      userId: user.id,
    };

    const payload = {
      email: user.email,
      amount: amount * 100,
      metadata,
      callback_url: callbackUrl,
    };

    const response = await this.paystack.initializeTransaction(payload);

    return {
      authorizationUrl: response.data.authorization_url,
      accessCode: response.data.access_code,
      reference: response.data.reference,
    };
  }



  /* =========================
     CREDIT WALLET (IDEMPOTENT)
     → Paystack Webhook
  ========================== */
  async credit(params: {
    userId: string
    amount: number
    reference: string
    category: TransactionCategory
    narration?: string
    meta?: Prisma.InputJsonValue
  }) {
    const { userId, amount, reference, category, narration, meta } = params

    // ✅ FETCH USER DATA FIRST
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, lastName: true },
    })

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // Auto-create wallet if it doesn't exist
        let wallet = await tx.wallet.findUnique({
          where: { userId },
        })

        if (!wallet) {
          wallet = await tx.wallet.create({
            data: {
              userId,
              balance: 0,
              currency: 'NGN',
              status: WalletStatus.ACTIVE,
              maxBalance: 100000000,
              maxTransaction: 50000000,
              dailyLimit: 100000000,
            },
          })

          console.log(`✅ Auto-created wallet for user ${userId}`)
        }

        if (wallet.status === WalletStatus.SUSPENDED)
          throw new ForbiddenException('Wallet is suspended')

        const before = wallet.balance
        const after = before.plus(amount)

        // Create transaction first (idempotency lock)
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'CREDIT',
            category,
            amount,
            balanceBefore: before,
            balanceAfter: after,
            reference,
            status: TransactionStatus.PAID,
            narration,
            meta,
          },
        })

        // Update wallet
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: after },
        })

        return { balance: after, balanceBefore: before, balanceAfter: after }
      })

      // ✅ Send email notification with captured user data
      setImmediate(async () => {
        try {
          if (user?.email) {
            await this.mailService.sendWalletCreditNotification({
              to: user.email, // ✅ Use captured user data
              userName: `${user.firstName} ${user.lastName || ''}`.trim(),
              amount: amount.toString(),
              reference,
              balanceBefore: result.balanceBefore.toString(),
              balanceAfter: result.balanceAfter.toString(),
              narration,
            })
          }
        } catch (emailError) {
          console.error('Failed to send wallet credit email:', emailError.message)
        }
      })

      return { balance: result.balance }
    } catch (error) {
      // Handle duplicate webhook safely
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingTxn = await this.prisma.walletTransaction.findUnique({
          where: { reference },
        })

        return {
          skipped: true,
          balance: existingTxn?.balanceAfter,
        }
      }

      throw error
    }
  }




  /* =========================
     DEBIT WALLET (PENDING)
     → VTPass / Services
  ========================== */
  /* =========================
     DEBIT WALLET (PENDING)
  ========================== */
  async debit(params: {
    userId: string
    amount: number
    reference: string
    category: TransactionCategory
    narration?: string
    meta?: Prisma.InputJsonValue
  }) {
    const { userId, amount, reference, category, narration, meta } = params

    // ✅ FETCH USER DATA FIRST (before transaction)
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, lastName: true },
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    // Rules first
    await this.limitsRule.checkTransactionLimits(userId, amount)
    await this.fraudRule.checkRapidTransactions(userId)
    await this.fraudRule.checkFailedAttempts(userId)

    const result = await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId } })

      if (!wallet) throw new NotFoundException('Wallet not found')
      if (wallet.status === WalletStatus.SUSPENDED)
        throw new ForbiddenException('Wallet is suspended')

      if (wallet.balance.lessThan(amount))
        throw new BadRequestException('Insufficient balance')

      const before = wallet.balance
      const after = before.minus(amount)

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: after },
      })

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'DEBIT',
          category,
          amount,
          balanceBefore: before,
          balanceAfter: after,
          reference,
          status: TransactionStatus.PENDING,
          narration,
          meta,
        },
      })

      return { balance: after, balanceBefore: before, balanceAfter: after }
    })

    // ✅ Send email notification OUTSIDE transaction with captured user data
    setImmediate(async () => {
      try {
        if (user.email) {
          await this.mailService.sendWalletDebitNotification({
            to: user.email, // ✅ Use captured user data
            userName: `${user.firstName} ${user.lastName || ''}`.trim(),
            amount: amount.toString(),
            reference,
            balanceBefore: result.balanceBefore.toString(),
            balanceAfter: result.balanceAfter.toString(),
            narration,
          })
        }
      } catch (emailError) {
        console.error('Failed to send wallet debit email:', emailError.message)
      }
    })

    return { balance: result.balance }
  }


  /* =========================
     MARK DEBIT SUCCESS
  ========================== */
  async markSuccess(reference: string) {
    return this.prisma.walletTransaction.update({
      where: { reference },
      data: { status: TransactionStatus.PAID },
    })
  }

  /* =========================
     REFUND WALLET
  ========================== */
  async refund(reference: string) {
    return this.prisma.$transaction(async (tx) => {
      const txn = await tx.walletTransaction.findUnique({
        where: { reference },
      })

      if (!txn || txn.status !== TransactionStatus.PENDING) return

      const wallet = await tx.wallet.findUnique({
        where: { id: txn.walletId },
      })

      if (!wallet) return

      const after = wallet.balance.plus(txn.amount)

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: after },
      })

      await tx.walletTransaction.update({
        where: { reference },
        data: { status: TransactionStatus.FAILED },
      })
    })
  }

  /* =========================
     HELPER METHODS FOR RULES
  ========================== */
  async getWalletByUserId(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')
    return wallet
  }

  async getTransactionById(idOrReference: string) {
    return this.prisma.walletTransaction.findFirst({
      where: {
        OR: [{ id: idOrReference }, { reference: idOrReference }],
      },
      include: { wallet: { include: { user: true } } },
    })
  }

  async getTodayDebit(userId: string) {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const end = new Date()
    end.setHours(23, 59, 59, 999)

    const result = await this.prisma.walletTransaction.aggregate({
      _sum: { amount: true },
      where: {
        wallet: { userId },
        type: 'DEBIT',
        status: TransactionStatus.PAID,
        createdAt: { gte: start, lte: end },
      },
    })

    return result._sum.amount || new Prisma.Decimal(0)
  }

  async getRecentTransactions(userId: string, minutes: number) {
    const since = new Date(Date.now() - minutes * 60 * 1000)
    return this.prisma.walletTransaction.findMany({
      where: {
        wallet: { userId },
        createdAt: { gte: since },
      },
    })
  }

  async getFailedTransactions(userId: string, hours: number) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000)
    return this.prisma.walletTransaction.findMany({
      where: {
        wallet: { userId },
        status: TransactionStatus.FAILED,
        createdAt: { gte: since },
      },
    })
  }

  async lockWallet(userId: string, reason: string) {
    return this.prisma.wallet.update({
      where: { userId },
      data: {
        status: WalletStatus.SUSPENDED,
        lockReason: reason,
        lockedAt: new Date(),
      },
    })
  }

  async getPaginatedTransactions(userId: string, take: number, skip: number) {
    return this.prisma.walletTransaction.findMany({
      where: { wallet: { userId } },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
  }

  async getWalletSummary(userId: string) {
    // 1️⃣ Fetch wallet
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    // 2️⃣ Today’s debit
    const todayDebit = await this.getTodayDebit(userId);

    // 3️⃣ Last 5 transactions
    const recentTransactions = await this.prisma.walletTransaction.findMany({
      where: { wallet: { userId } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // 4️⃣ Build summary response
    return {
      balance: wallet.balance,
      currency: wallet.currency ?? 'NGN',
      status: wallet.status,
      todayDebit,
      recentTransactions,
      limits: {
        maxBalance: wallet.maxBalance,
        maxTransaction: wallet.maxTransaction,
        dailyLimit: wallet.dailyLimit,
      },
      updatedAt: wallet.updatedAt,
    };
  }


  async unlockWallet(userId: string) {
    return this.prisma.wallet.update({
      where: { userId },
      data: {
        status: WalletStatus.ACTIVE,
        lockReason: null,
        lockedAt: null,
      },
    });
  }

}