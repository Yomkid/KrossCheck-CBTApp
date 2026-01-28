// admin-wallet.service.ts (FIXED)
import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TransactionCategory, TransactionStatus, WalletStatus } from '@prisma/client';

@Injectable()
export class AdminWalletService {
  constructor(private prisma: PrismaService) {}

  /* ============================================
     DASHBOARD OVERVIEW
  ============================================ */

  /**
   * Get admin dashboard overview
   * Shows key metrics for wallet system
   */
  async getDashboardOverview() {
    const [
      totalWallets,
      activeWallets,
      suspendedWallets,
      totalBalance,
      todayTransactions,
      todayVolume,
      pendingTransactions,
    ] = await Promise.all([
      // Total wallets
      this.prisma.wallet.count(),

      // Active wallets
      this.prisma.wallet.count({
        where: { status: WalletStatus.ACTIVE },
      }),

      // Suspended wallets
      this.prisma.wallet.count({
        where: { status: WalletStatus.SUSPENDED },
      }),

      // Total balance across all wallets
      this.prisma.wallet.aggregate({
        _sum: { balance: true },
      }),

      // Today's transactions count
      this.prisma.walletTransaction.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),

      // Today's transaction volume
      this.prisma.walletTransaction.aggregate({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
        _sum: { amount: true },
      }),

      // Pending transactions
      this.prisma.walletTransaction.count({
        where: { status: TransactionStatus.PENDING },
      }),
    ]);

    return {
      wallets: {
        total: totalWallets,
        active: activeWallets,
        suspended: suspendedWallets,
      },
      balance: {
        total: totalBalance._sum.balance?.toNumber() || 0,
        currency: 'NGN',
      },
      today: {
        transactionCount: todayTransactions,
        transactionVolume: todayVolume._sum.amount?.toNumber() || 0,
      },
      alerts: {
        pendingTransactions,
      },
    };
  }

  /**
   * Get recent transactions across all users
   */
  async getRecentTransactions(limit: number = 20) {
    const transactions = await this.prisma.walletTransaction.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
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
    });

    return transactions.map((txn) => ({
      id: txn.id,
      reference: txn.reference,
      type: txn.type,
      category: txn.category,
      amount: txn.amount.toNumber(),
      status: txn.status,
      createdAt: txn.createdAt,
      user: {
        id: txn.wallet.user.id,
        email: txn.wallet.user.email,
        name: `${txn.wallet.user.firstName || ''} ${txn.wallet.user.lastName || ''}`.trim(),
      },
    }));
  }

  /**
   * Get wallets with filters
   */
  async getWallets(params: {
    status?: WalletStatus;
    minBalance?: number;
    maxBalance?: number;
    limit?: number;
    skip?: number;
  }) {
    const { status, minBalance, maxBalance, limit = 50, skip = 0 } = params;

    const where: Prisma.WalletWhereInput = {};

    if (status) where.status = status;
    
    // Fixed: Properly type the balance filter
    if (minBalance !== undefined || maxBalance !== undefined) {
      const balanceFilter: Prisma.DecimalFilter<'Wallet'> = {};
      if (minBalance !== undefined) balanceFilter.gte = new Prisma.Decimal(minBalance);
      if (maxBalance !== undefined) balanceFilter.lte = new Prisma.Decimal(maxBalance);
      where.balance = balanceFilter;
    }

    const [wallets, total] = await Promise.all([
      this.prisma.wallet.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
        orderBy: { balance: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.wallet.count({ where }),
    ]);

    return {
      wallets: wallets.map((w) => ({
        id: w.id,
        userId: w.userId,
        balance: w.balance.toNumber(),
        currency: w.currency,
        status: w.status,
        user: {
          email: w.user.email,
          name: `${w.user.firstName || ''} ${w.user.lastName || ''}`.trim(),
          phone: w.user.phone,
        },
        limits: {
          maxBalance: w.maxBalance.toNumber(),
          maxTransaction: w.maxTransaction.toNumber(),
          dailyLimit: w.dailyLimit.toNumber(),
        },
        lockInfo: w.status === WalletStatus.SUSPENDED ? {
          reason: w.lockReason,
          lockedAt: w.lockedAt,
        } : null,
        createdAt: w.createdAt,
        updatedAt: w.updatedAt,
      })),
      pagination: {
        total,
        limit,
        skip,
        hasMore: skip + limit < total,
      },
    };
  }

  /* ============================================
     USER SEARCH & MANAGEMENT
  ============================================ */

  /**
   * Search users by email, phone, or wallet ID
   */
  async searchUsers(query: string) {
    const users = await this.prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
          { Wallet: { id: query } },
        ],
      },
      include: {
        Wallet: true,
      },
      take: 20,
    });

    return users.map((user) => ({
      id: user.id,
      email: user.email,
      name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      phone: user.phone,
      wallet: user.Wallet ? {
        id: user.Wallet.id,
        balance: user.Wallet.balance.toNumber(),
        status: user.Wallet.status,
      } : null,
    }));
  }

  /**
   * Get user wallet details with full information
   */
  async getUserWalletDetails(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            createdAt: true,
          },
        },
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found for this user');
    }

    // Get transaction statistics
    const [totalCredit, totalDebit, transactionCount] = await Promise.all([
      this.prisma.walletTransaction.aggregate({
        where: {
          walletId: wallet.id,
          type: 'CREDIT',
          status: TransactionStatus.PAID,
        },
        _sum: { amount: true },
      }),
      this.prisma.walletTransaction.aggregate({
        where: {
          walletId: wallet.id,
          type: 'DEBIT',
          status: TransactionStatus.PAID,
        },
        _sum: { amount: true },
      }),
      this.prisma.walletTransaction.count({
        where: { walletId: wallet.id },
      }),
    ]);

    return {
      wallet: {
        id: wallet.id,
        balance: wallet.balance.toNumber(),
        currency: wallet.currency,
        status: wallet.status,
        limits: {
          maxBalance: wallet.maxBalance.toNumber(),
          maxTransaction: wallet.maxTransaction.toNumber(),
          dailyLimit: wallet.dailyLimit.toNumber(),
        },
        lockInfo: wallet.status === WalletStatus.SUSPENDED ? {
          reason: wallet.lockReason,
          lockedAt: wallet.lockedAt,
        } : null,
        createdAt: wallet.createdAt,
        updatedAt: wallet.updatedAt,
      },
      user: {
        id: wallet.user.id,
        email: wallet.user.email,
        name: `${wallet.user.firstName || ''} ${wallet.user.lastName || ''}`.trim(),
        phone: wallet.user.phone,
        joinedAt: wallet.user.createdAt,
      },
      statistics: {
        totalCredit: totalCredit._sum.amount?.toNumber() || 0,
        totalDebit: totalDebit._sum.amount?.toNumber() || 0,
        transactionCount,
      },
    };
  }

  /**
   * Get user transaction history
   */
  async getUserTransactionHistory(
    userId: string,
    params: {
      limit?: number;
      skip?: number;
      status?: TransactionStatus;
      type?: 'CREDIT' | 'DEBIT';
      category?: TransactionCategory;
    }
  ) {
    const { limit = 50, skip = 0, status, type, category } = params;

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    const where: Prisma.WalletTransactionWhereInput = {
      walletId: wallet.id,
    };

    if (status) where.status = status;
    if (type) where.type = type;
    if (category) where.category = category;

    const [transactions, total] = await Promise.all([
      this.prisma.walletTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.walletTransaction.count({ where }),
    ]);

    return {
      transactions: transactions.map((txn) => ({
        id: txn.id,
        reference: txn.reference,
        type: txn.type,
        category: txn.category,
        amount: txn.amount.toNumber(),
        balanceBefore: txn.balanceBefore.toNumber(),
        balanceAfter: txn.balanceAfter.toNumber(),
        status: txn.status,
        narration: txn.narration,
        createdAt: txn.createdAt,
      })),
      pagination: {
        total,
        limit,
        skip,
        hasMore: skip + limit < total,
      },
    };
  }

  /* ============================================
     WALLET MANAGEMENT ACTIONS
  ============================================ */

  /**
   * Lock/Suspend a wallet
   */
  async lockWallet(userId: string, reason: string, adminId: string) {
    const wallet = await this.prisma.wallet.update({
      where: { userId },
      data: {
        status: WalletStatus.SUSPENDED,
        lockReason: reason,
        lockedAt: new Date(),
      },
    });

    // Create audit log
    await this.createAuditLog({
      adminId,
      action: 'WALLET_LOCKED',
      entityType: 'WALLET',
      entityId: wallet.id,
      metadata: { userId, reason },
    });

    return wallet;
  }

  /**
   * Unlock/Activate a wallet
   */
  async unlockWallet(userId: string, adminId: string) {
    const wallet = await this.prisma.wallet.update({
      where: { userId },
      data: {
        status: WalletStatus.ACTIVE,
        lockReason: null,
        lockedAt: null,
      },
    });

    // Create audit log
    await this.createAuditLog({
      adminId,
      action: 'WALLET_UNLOCKED',
      entityType: 'WALLET',
      entityId: wallet.id,
      metadata: { userId },
    });

    return wallet;
  }

  /**
   * Update wallet limits
   */
  async updateWalletLimits(
    userId: string,
    limits: {
      maxBalance?: number;
      maxTransaction?: number;
      dailyLimit?: number;
    },
    adminId: string
  ) {
    const updateData: Prisma.WalletUpdateInput = {};

    if (limits.maxBalance !== undefined) {
      updateData.maxBalance = new Prisma.Decimal(limits.maxBalance);
    }
    if (limits.maxTransaction !== undefined) {
      updateData.maxTransaction = new Prisma.Decimal(limits.maxTransaction);
    }
    if (limits.dailyLimit !== undefined) {
      updateData.dailyLimit = new Prisma.Decimal(limits.dailyLimit);
    }

    const wallet = await this.prisma.wallet.update({
      where: { userId },
      data: updateData,
    });

    // Create audit log
    await this.createAuditLog({
      adminId,
      action: 'WALLET_LIMITS_UPDATED',
      entityType: 'WALLET',
      entityId: wallet.id,
      metadata: { userId, limits },
    });

    return wallet;
  }

  /* ============================================
     AUDIT LOGGING
  ============================================ */

  private async createAuditLog(params: {
    adminId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: any;
  }) {
    return this.prisma.auditLog.create({
      data: {
        userId: params.adminId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadata: params.metadata,
      },
    });
  }
}