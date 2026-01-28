// admin-manual-operations.service.ts
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TransactionCategory, TransactionStatus, WalletStatus } from '@prisma/client';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class AdminManualOperationsService {
  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
  ) {}

  /* ============================================
     MANUAL CREDIT
  ============================================ */

  /**
   * Manually credit a user's wallet (Admin only)
   * Used for: Refunds, Promotions, Error corrections
   */
  async manualCredit(params: {
    userId: string;
    amount: number;
    reason: string;
    adminId: string;
    category?: TransactionCategory;
    sendNotification?: boolean;
  }) {
    const { userId, amount, reason, adminId, category = TransactionCategory.ADMIN_ADJUSTMENT, sendNotification = true } = params;

    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (!reason || reason.trim().length < 10) {
      throw new BadRequestException('Reason must be at least 10 characters');
    }

    // Get admin details
    const admin = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { email: true, firstName: true, lastName: true },
    });

    if (!admin) {
      throw new NotFoundException('Admin user not found');
    }

    // Get user details
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, lastName: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Get or create wallet
      let wallet = await tx.wallet.findUnique({
        where: { userId },
      });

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
        });
      }

      if (wallet.status === WalletStatus.SUSPENDED) {
        throw new BadRequestException('Cannot credit a suspended wallet. Unlock it first.');
      }

      const before = wallet.balance;
      const after = before.plus(amount);

      // Create transaction
      const reference = `ADMIN-CR-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      
      const transaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'CREDIT',
          category,
          amount,
          balanceBefore: before,
          balanceAfter: after,
          reference,
          status: TransactionStatus.PAID,
          narration: `Admin Credit: ${reason}`,
          meta: {
            adminId,
            adminEmail: admin.email,
            adminName: `${admin.firstName || ''} ${admin.lastName || ''}`.trim(),
            reason,
            manualOperation: true,
            timestamp: new Date().toISOString(),
          },
        },
      });

      // Update wallet
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: after },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'MANUAL_CREDIT',
          entityType: 'WALLET',
          entityId: wallet.id,
          metadata: {
            targetUserId: userId,
            amount,
            reason,
            reference,
          },
        },
      });

      return { transaction, before, after };
    });

    // Send email notification
    if (sendNotification) {
      setImmediate(async () => {
        try {
          await this.mailService.sendWalletCreditNotification({
            to: user.email,
            userName: `${user.firstName} ${user.lastName || ''}`.trim(),
            amount: amount.toString(),
            reference: result.transaction.reference,
            balanceBefore: result.before.toString(),
            balanceAfter: result.after.toString(),
            narration: result.transaction.narration || undefined,
          });
        } catch (error) {
          console.error('Failed to send manual credit email:', error);
        }
      });
    }

    return {
      success: true,
      transaction: {
        id: result.transaction.id,
        reference: result.transaction.reference,
        amount: result.transaction.amount.toNumber(),
        balanceBefore: result.before.toNumber(),
        balanceAfter: result.after.toNumber(),
        narration: result.transaction.narration,
        createdAt: result.transaction.createdAt,
      },
      message: `Successfully credited ${amount} NGN to user's wallet`,
    };
  }

  /* ============================================
     MANUAL DEBIT
  ============================================ */

  /**
   * Manually debit a user's wallet (Admin only)
   * Used for: Error corrections, Chargebacks, Penalties
   */
  async manualDebit(params: {
    userId: string;
    amount: number;
    reason: string;
    adminId: string;
    category?: TransactionCategory;
    sendNotification?: boolean;
  }) {
    const { userId, amount, reason, adminId, category = TransactionCategory.ADMIN_ADJUSTMENT, sendNotification = true } = params;

    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (!reason || reason.trim().length < 10) {
      throw new BadRequestException('Reason must be at least 10 characters');
    }

    // Get admin details
    const admin = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { email: true, firstName: true, lastName: true },
    });

    if (!admin) {
      throw new NotFoundException('Admin user not found');
    }

    // Get user details
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, lastName: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { userId },
      });

      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      if (wallet.status === WalletStatus.SUSPENDED) {
        throw new BadRequestException('Cannot debit a suspended wallet. Unlock it first.');
      }

      if (wallet.balance.lessThan(amount)) {
        throw new BadRequestException(
          `Insufficient balance. Current: ${wallet.balance.toNumber()} NGN, Required: ${amount} NGN`
        );
      }

      const before = wallet.balance;
      const after = before.minus(amount);

      // Create transaction
      const reference = `ADMIN-DR-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      
      const transaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'DEBIT',
          category,
          amount,
          balanceBefore: before,
          balanceAfter: after,
          reference,
          status: TransactionStatus.PAID,
          narration: `Admin Debit: ${reason}`,
          meta: {
            adminId,
            adminEmail: admin.email,
            adminName: `${admin.firstName || ''} ${admin.lastName || ''}`.trim(),
            reason,
            manualOperation: true,
            timestamp: new Date().toISOString(),
          },
        },
      });

      // Update wallet
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: after },
      });

      // Create audit log
      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'MANUAL_DEBIT',
          entityType: 'WALLET',
          entityId: wallet.id,
          metadata: {
            targetUserId: userId,
            amount,
            reason,
            reference,
          },
        },
      });

      return { transaction, before, after };
    });

    // Send email notification
    if (sendNotification) {
      setImmediate(async () => {
        try {
          await this.mailService.sendWalletDebitNotification({
            to: user.email,
            userName: `${user.firstName} ${user.lastName || ''}`.trim(),
            amount: amount.toString(),
            reference: result.transaction.reference,
            balanceBefore: result.before.toString(),
            balanceAfter: result.after.toString(),
            narration: result.transaction.narration || undefined,
          });
        } catch (error) {
          console.error('Failed to send manual debit email:', error);
        }
      });
    }

    return {
      success: true,
      transaction: {
        id: result.transaction.id,
        reference: result.transaction.reference,
        amount: result.transaction.amount.toNumber(),
        balanceBefore: result.before.toNumber(),
        balanceAfter: result.after.toNumber(),
        narration: result.transaction.narration,
        createdAt: result.transaction.createdAt,
      },
      message: `Successfully debited ${amount} NGN from user's wallet`,
    };
  }

  /* ============================================
     REVERSE TRANSACTION
  ============================================ */

  /**
   * Reverse a transaction (Admin only)
   * Creates opposite transaction to undo the original
   */
  async reverseTransaction(params: {
    transactionId: string;
    reason: string;
    adminId: string;
  }) {
    const { transactionId, reason, adminId } = params;

    if (!reason || reason.trim().length < 10) {
      throw new BadRequestException('Reason must be at least 10 characters');
    }

    const originalTxn = await this.prisma.walletTransaction.findUnique({
      where: { id: transactionId },
      include: { wallet: { include: { user: true } } },
    });

    if (!originalTxn) {
      throw new NotFoundException('Transaction not found');
    }

    if (originalTxn.status === TransactionStatus.FAILED) {
      throw new BadRequestException('Cannot reverse a failed transaction');
    }

    // Check if already reversed
    const existingReversal = await this.prisma.walletTransaction.findFirst({
      where: {
        meta: {
          path: ['reversedTransactionId'],
          equals: transactionId,
        },
      },
    });

    if (existingReversal) {
      throw new BadRequestException('Transaction has already been reversed');
    }

    // Reverse is opposite operation
    const reverseType = originalTxn.type === 'CREDIT' ? 'DEBIT' : 'CREDIT';
    
    if (reverseType === 'CREDIT') {
      return this.manualCredit({
        userId: originalTxn.wallet.userId,
        amount: originalTxn.amount.toNumber(),
        reason: `Reversal: ${reason} (Original Ref: ${originalTxn.reference})`,
        adminId,
        category: TransactionCategory.REFUND,
      });
    } else {
      return this.manualDebit({
        userId: originalTxn.wallet.userId,
        amount: originalTxn.amount.toNumber(),
        reason: `Reversal: ${reason} (Original Ref: ${originalTxn.reference})`,
        adminId,
        category: TransactionCategory.ADMIN_ADJUSTMENT,
      });
    }
  }

  /* ============================================
     AUDIT LOGS
  ============================================ */

  /**
   * Get admin action audit logs
   */
  async getAdminAuditLogs(params: {
    adminId?: string;
    action?: string;
    entityType?: string;
    limit?: number;
    skip?: number;
  }) {
    const { adminId, action, entityType, limit = 50, skip = 0 } = params;

    const where: Prisma.AuditLogWhereInput = {};

    if (adminId) where.userId = adminId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      logs: logs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        metadata: log.metadata,
        admin: {
          email: log.user?.email,
          name: log.user ? `${log.user.firstName || ''} ${log.user.lastName || ''}`.trim() : null,
        },
        createdAt: log.createdAt,
      })),
      pagination: {
        total,
        limit,
        skip,
        hasMore: skip + limit < total,
      },
    };
  }
}