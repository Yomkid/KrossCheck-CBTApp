// admin-transaction-export.service.ts (FIXED)
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, TransactionStatus, TransactionCategory } from '@prisma/client';
import * as json2csv from 'json2csv';

@Injectable()
export class AdminTransactionExportService {
  constructor(private prisma: PrismaService) {}

  /* ============================================
     TRANSACTION FILTERING & SEARCH
  ============================================ */

  /**
   * Get transactions with advanced filters
   */
  async getTransactions(params: {
    userId?: string;
    status?: TransactionStatus;
    type?: 'CREDIT' | 'DEBIT';
    category?: TransactionCategory;
    reference?: string;
    minAmount?: number;
    maxAmount?: number;
    fromDate?: Date;
    toDate?: Date;
    limit?: number;
    skip?: number;
  }) {
    const {
      userId,
      status,
      type,
      category,
      reference,
      minAmount,
      maxAmount,
      fromDate,
      toDate,
      limit = 50,
      skip = 0,
    } = params;

    const where: Prisma.WalletTransactionWhereInput = {};

    if (userId) where.wallet = { userId };
    if (status) where.status = status;
    if (type) where.type = type;
    if (category) where.category = category;
    if (reference) where.reference = { contains: reference };
    
    if (minAmount !== undefined || maxAmount !== undefined) {
      where.amount = {};
      if (minAmount !== undefined) where.amount.gte = new Prisma.Decimal(minAmount);
      if (maxAmount !== undefined) where.amount.lte = new Prisma.Decimal(maxAmount);
    }

    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = fromDate;
      if (toDate) where.createdAt.lte = toDate;
    }

    const [transactions, total] = await Promise.all([
      this.prisma.walletTransaction.findMany({
        where,
        include: {
          wallet: {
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
          },
        },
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
        user: {
          id: txn.wallet.user.id,
          email: txn.wallet.user.email,
          name: `${txn.wallet.user.firstName || ''} ${txn.wallet.user.lastName || ''}`.trim(),
          phone: txn.wallet.user.phone,
        },
        meta: txn.meta,
      })),
      pagination: {
        total,
        limit,
        skip,
        hasMore: skip + limit < total,
      },
    };
  }

  /**
   * Search transactions by reference, user email, or amount
   */
  async searchTransactions(query: string, limit: number = 20) {
    const transactions = await this.prisma.walletTransaction.findMany({
      where: {
        OR: [
          { reference: { contains: query, mode: 'insensitive' } },
          { narration: { contains: query, mode: 'insensitive' } },
          { wallet: { user: { email: { contains: query, mode: 'insensitive' } } } },
        ],
      },
      include: {
        wallet: {
          include: {
            user: {
              select: {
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
        email: txn.wallet.user.email,
        name: `${txn.wallet.user.firstName || ''} ${txn.wallet.user.lastName || ''}`.trim(),
      },
    }));
  }

  /* ============================================
     CSV EXPORT
  ============================================ */

  /**
   * Export transactions to CSV
   */
  async exportToCSV(params: {
    userId?: string;
    status?: TransactionStatus;
    type?: 'CREDIT' | 'DEBIT';
    category?: TransactionCategory;
    fromDate?: Date;
    toDate?: Date;
  }): Promise<string> {
    const { userId, status, type, category, fromDate, toDate } = params;

    const where: Prisma.WalletTransactionWhereInput = {};

    if (userId) where.wallet = { userId };
    if (status) where.status = status;
    if (type) where.type = type;
    if (category) where.category = category;
    
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = fromDate;
      if (toDate) where.createdAt.lte = toDate;
    }

    const transactions = await this.prisma.walletTransaction.findMany({
      where,
      include: {
        wallet: {
          include: {
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Prepare data for CSV
    const csvData = transactions.map((txn) => ({
      'Transaction ID': txn.id,
      'Reference': txn.reference,
      'Date': txn.createdAt.toISOString(),
      'User Email': txn.wallet.user.email,
      'User Name': `${txn.wallet.user.firstName || ''} ${txn.wallet.user.lastName || ''}`.trim(),
      'User Phone': txn.wallet.user.phone || '',
      'Type': txn.type,
      'Category': txn.category,
      'Amount (NGN)': txn.amount.toNumber(),
      'Balance Before (NGN)': txn.balanceBefore.toNumber(),
      'Balance After (NGN)': txn.balanceAfter.toNumber(),
      'Status': txn.status,
      'Narration': txn.narration || '',
    }));

    // Convert to CSV
    const parser = new json2csv.Parser();
    const csv = parser.parse(csvData);

    return csv;
  }

  /* ============================================
     TRANSACTION STATISTICS
  ============================================ */

  /**
   * Get transaction statistics for a period
   */
  async getTransactionStatistics(params: {
    fromDate?: Date;
    toDate?: Date;
    userId?: string;
  }) {
    const { fromDate, toDate, userId } = params;

    const where: Prisma.WalletTransactionWhereInput = {};

    if (userId) where.wallet = { userId };
    
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = fromDate;
      if (toDate) where.createdAt.lte = toDate;
    }

    const [
      totalTransactions,
      totalCredits,
      totalDebits,
      paidTransactions,
      pendingTransactions,
      failedTransactions,
    ] = await Promise.all([
      // Total count
      this.prisma.walletTransaction.count({ where }),

      // Total credits
      this.prisma.walletTransaction.aggregate({
        where: { ...where, type: 'CREDIT', status: TransactionStatus.PAID },
        _sum: { amount: true },
        _count: true,
      }),

      // Total debits
      this.prisma.walletTransaction.aggregate({
        where: { ...where, type: 'DEBIT', status: TransactionStatus.PAID },
        _sum: { amount: true },
        _count: true,
      }),

      // Paid
      this.prisma.walletTransaction.count({
        where: { ...where, status: TransactionStatus.PAID },
      }),

      // Pending
      this.prisma.walletTransaction.count({
        where: { ...where, status: TransactionStatus.PENDING },
      }),

      // Failed
      this.prisma.walletTransaction.count({
        where: { ...where, status: TransactionStatus.FAILED },
      }),
    ]);

    return {
      total: totalTransactions,
      byType: {
        credits: {
          count: totalCredits._count,
          amount: totalCredits._sum.amount?.toNumber() || 0,
        },
        debits: {
          count: totalDebits._count,
          amount: totalDebits._sum.amount?.toNumber() || 0,
        },
      },
      byStatus: {
        paid: paidTransactions,
        pending: pendingTransactions,
        failed: failedTransactions,
      },
      netFlow: (totalCredits._sum.amount?.toNumber() || 0) - (totalDebits._sum.amount?.toNumber() || 0),
    };
  }

  /* ============================================
     DAILY REPORTS
  ============================================ */

  /**
   * Generate daily transaction report
   */
  async getDailyReport(date: Date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const stats = await this.getTransactionStatistics({
      fromDate: startOfDay,
      toDate: endOfDay,
    });

    // Get transaction breakdown by category
    const byCategory = await this.prisma.walletTransaction.groupBy({
      by: ['category'],
      where: {
        createdAt: { gte: startOfDay, lte: endOfDay },
        status: TransactionStatus.PAID,
      },
      _sum: { amount: true },
      _count: true,
    });

    return {
      date: date.toISOString().split('T')[0],
      summary: stats,
      byCategory: byCategory.map((cat) => ({
        category: cat.category,
        count: cat._count,
        amount: cat._sum.amount?.toNumber() || 0,
      })),
    };
  }

  /**
   * Generate monthly transaction report
   */
  async getMonthlyReport(year: number, month: number) {
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const stats = await this.getTransactionStatistics({
      fromDate: startOfMonth,
      toDate: endOfMonth,
    });

    // Get daily breakdown - with explicit type
    const dailyStats: Array<{
      date: string;
      total: number;
      byType: {
        credits: { count: number; amount: number };
        debits: { count: number; amount: number };
      };
      byStatus: {
        paid: number;
        pending: number;
        failed: number;
      };
      netFlow: number;
    }> = [];
    const currentDate = new Date(startOfMonth);
    
    while (currentDate <= endOfMonth) {
      const dayStart = new Date(currentDate);
      dayStart.setHours(0, 0, 0, 0);
      
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);

      const dayStats = await this.getTransactionStatistics({
        fromDate: dayStart,
        toDate: dayEnd,
      });

      dailyStats.push({
        date: currentDate.toISOString().split('T')[0],
        ...dayStats,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return {
      period: `${year}-${month.toString().padStart(2, '0')}`,
      summary: stats,
      daily: dailyStats,
    };
  }
}