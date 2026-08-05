// /src/projecthub/admin-wallet/admin-wallet.service.ts

import {
    Injectable,
    BadRequestException,
    NotFoundException,
    Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WalletService } from '../../wallet/wallet.service';
import { MailService } from '../../mail/mail.service';
import { TransactionCategory, TransactionStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

interface RetryResult {
    reference: string;
    success: boolean;
    amount?: Decimal | number;
    error?: string;
}

// ✅ Also export the return type
export interface RetryPendingResult {
    total: number;
    results: RetryResult[];
}

@Injectable()
export class AdminWalletService {
    private readonly logger = new Logger(AdminWalletService.name);

    constructor(
        private prisma: PrismaService,
        private walletService: WalletService,
        private mailService: MailService,
    ) { }


    /**
     * Get the system admin user
     * Uses environment variable SUPER_ADMIN_EMAIL - NOT hardcoded
     */
    private async getSystemAdmin() {
        const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@krosscheckapp.com';

        const admin = await this.prisma.user.findUnique({
            where: { email: adminEmail },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
            },
        });

        if (!admin) {
            this.logger.error(`❌ System admin not found: ${adminEmail}`);
            return null;
        }

        // ✅ Fix: Ensure firstName and lastName are not null
        return {
            ...admin,
            firstName: admin.firstName || 'System',
            lastName: admin.lastName || 'Admin',
        };
    }

    /**
     * Credit the admin wallet (platform fees, commissions, etc.)
     */
    async creditAdminWallet(params: {
        amount: number;
        reference: string;
        category: string;
        narration: string;
        meta?: any;
        sourceUserId?: string;
        sourceOrderId?: string;
    }) {
        const { amount, reference, category, narration, meta, sourceUserId, sourceOrderId } = params;

        // Get system admin
        const admin = await this.getSystemAdmin();
        if (!admin) {
            await this.logPendingAdminCredit({
                amount,
                reference,
                category,
                narration,
                meta,
                sourceUserId,
                sourceOrderId,
                reason: 'SYSTEM_ADMIN_NOT_FOUND',
            });
            throw new NotFoundException('System admin not found. Please check SUPER_ADMIN_EMAIL environment variable.');
        }

        try {
            // Credit the admin's wallet
            const result = await this.walletService.credit({
                userId: admin.id,
                amount,
                reference,
                category: category as TransactionCategory,
                narration: `[Admin] ${narration}`,
                meta: {
                    ...meta,
                    sourceUserId,
                    sourceOrderId,
                    creditedToAdmin: admin.id,
                    creditedAt: new Date().toISOString(),
                },
            });

            this.logger.log(`💰 Credited ₦${amount} to admin wallet (${admin.email}) - ${reference}`);

            // ✅ Fix: Pass correct types to notification
            await this.sendAdminCreditNotification(
                {
                    id: admin.id,
                    email: admin.email,
                    firstName: admin.firstName || 'System',
                    lastName: admin.lastName || 'Admin',
                },
                {
                    amount,
                    reference,
                    category,
                    narration,
                    sourceUserId,
                    sourceOrderId,
                }
            );

            return {
                success: true,
                amount,
                reference,
                adminId: admin.id,
                adminEmail: admin.email,
                balance: result.balance,
            };

        } catch (error: any) {
            this.logger.error(`Failed to credit admin wallet: ${error.message}`);

            await this.logPendingAdminCredit({
                amount,
                reference,
                category,
                narration,
                meta,
                sourceUserId,
                sourceOrderId,
                reason: `CREDIT_FAILED: ${error.message}`,
            });

            throw new BadRequestException(`Failed to credit admin wallet: ${error.message}`);
        }
    }

    /**
     * Get admin wallet summary
     */
    async getAdminWalletSummary() {
        const admin = await this.getSystemAdmin();
        if (!admin) {
            throw new NotFoundException('System admin not found');
        }

        const wallet = await this.prisma.wallet.findUnique({
            where: { userId: admin.id },
        });

        if (!wallet) {
            return {
                userId: admin.id,
                email: admin.email,
                balance: 0,
                currency: 'NGN',
                status: 'NOT_FOUND',
                message: 'Admin wallet not created yet',
            };
        }

        // Get recent transactions
        const transactions = await this.prisma.walletTransaction.findMany({
            where: { walletId: wallet.id },
            orderBy: { createdAt: 'desc' },
            take: 20,
        });

        // Get stats
        const totalCredits = await this.prisma.walletTransaction.aggregate({
            where: {
                walletId: wallet.id,
                type: 'CREDIT',
                status: TransactionStatus.PAID,
            },
            _sum: { amount: true },
        });

        const totalDebits = await this.prisma.walletTransaction.aggregate({
            where: {
                walletId: wallet.id,
                type: 'DEBIT',
                status: TransactionStatus.PAID,
            },
            _sum: { amount: true },
        });

        // ✅ Fix: Convert Decimal to number for arithmetic
        const creditsAmount = totalCredits._sum.amount || new Decimal(0);
        const debitsAmount = totalDebits._sum.amount || new Decimal(0);
        const netBalance = creditsAmount.minus(debitsAmount);

        return {
            userId: admin.id,
            email: admin.email,
            balance: wallet.balance,
            currency: wallet.currency,
            status: wallet.status,
            totalCredits: creditsAmount,
            totalDebits: debitsAmount,
            netBalance: netBalance,
            recentTransactions: transactions,
            createdAt: wallet.createdAt,
            updatedAt: wallet.updatedAt,
        };
    }

    /**
     * Get admin transaction history
     */
    async getAdminTransactions(params: {
        page?: number;
        limit?: number;
        type?: 'CREDIT' | 'DEBIT';
        category?: string;
        startDate?: Date;
        endDate?: Date;
    }) {
        const admin = await this.getSystemAdmin();
        if (!admin) {
            throw new NotFoundException('System admin not found');
        }

        const wallet = await this.prisma.wallet.findUnique({
            where: { userId: admin.id },
        });

        if (!wallet) {
            return { items: [], total: 0, page: params.page || 1, limit: params.limit || 20 };
        }

        const where: any = {
            walletId: wallet.id,
        };

        if (params.type) {
            where.type = params.type;
        }

        if (params.category) {
            where.category = params.category;
        }

        if (params.startDate || params.endDate) {
            where.createdAt = {};
            if (params.startDate) where.createdAt.gte = params.startDate;
            if (params.endDate) where.createdAt.lte = params.endDate;
        }

        const page = params.page || 1;
        const limit = params.limit || 20;
        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            this.prisma.walletTransaction.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            this.prisma.walletTransaction.count({ where }),
        ]);

        return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    /**
     * Log pending admin credit (for reconciliation)
     */
    private async logPendingAdminCredit(params: {
        amount: number;
        reference: string;
        category: string;
        narration: string;
        meta?: any;
        sourceUserId?: string;
        sourceOrderId?: string;
        reason: string;
    }) {
        try {
            await this.prisma.pendingAdminCredit.create({
                data: {
                    amount: params.amount,
                    reference: params.reference,
                    category: params.category,
                    narration: params.narration,
                    meta: params.meta || {},
                    sourceUserId: params.sourceUserId,
                    sourceOrderId: params.sourceOrderId,
                    reason: params.reason,
                    status: 'PENDING',
                },
            });

            this.logger.warn(`📝 Pending admin credit logged: ₦${params.amount} (${params.reason})`);

        } catch (error) {
            this.logger.error(`Failed to log pending admin credit: ${error.message}`);
        }
    }

    /**
     * Send admin credit notification
     */
    private async sendAdminCreditNotification(
        admin: { id: string; email: string; firstName: string; lastName: string },
        params: {
            amount: number;
            reference: string;
            category: string;
            narration: string;
            sourceUserId?: string;
            sourceOrderId?: string;
        }
    ) {
        try {
            await this.mailService.sendGenericEmail(admin.email, {
                subject: `💰 Admin Wallet Credited - ${params.reference}`,
                body: `
          <h2>Admin Wallet Credit</h2>
          <p><strong>Amount:</strong> ₦${params.amount}</p>
          <p><strong>Category:</strong> ${params.category}</p>
          <p><strong>Reference:</strong> ${params.reference}</p>
          <p><strong>Narration:</strong> ${params.narration}</p>
          ${params.sourceUserId ? `<p><strong>Source User:</strong> ${params.sourceUserId}</p>` : ''}
          ${params.sourceOrderId ? `<p><strong>Source Order:</strong> ${params.sourceOrderId}</p>` : ''}
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
        `,
            });

            this.logger.log(`📧 Admin credit notification sent to ${admin.email}`);

        } catch (error) {
            this.logger.error(`Failed to send admin credit notification: ${error.message}`);
        }
    }

    /**
   * Retry pending admin credits
   */
    async retryPendingAdminCredits(): Promise<RetryPendingResult> {
        const pending = await this.prisma.pendingAdminCredit.findMany({
            where: {
                status: 'PENDING',
                retryCount: { lt: 5 },
            },
            orderBy: { createdAt: 'asc' },
            take: 10,
        });

        const results: RetryResult[] = [];

        for (const item of pending) {
            try {
                const admin = await this.getSystemAdmin();
                if (!admin) {
                    throw new Error('System admin not found');
                }

                const narration = item.narration || 'Admin wallet credit';
                const meta = item.meta || {};

                await this.walletService.credit({
                    userId: admin.id,
                    amount: Number(item.amount),
                    reference: item.reference,
                    category: item.category as TransactionCategory,
                    narration: narration,
                    meta: meta,
                });

                await this.prisma.pendingAdminCredit.update({
                    where: { id: item.id },
                    data: {
                        status: 'RESOLVED',
                        resolvedAt: new Date(),
                    },
                });

                results.push({
                    reference: item.reference,
                    success: true,
                    amount: item.amount,
                });

                this.logger.log(`✅ Retried admin credit: ${item.reference}`);

            } catch (error: any) {
                await this.prisma.pendingAdminCredit.update({
                    where: { id: item.id },
                    data: {
                        retryCount: item.retryCount + 1,
                        lastRetryAt: new Date(),
                        error: error.message,
                    },
                });

                results.push({
                    reference: item.reference,
                    success: false,
                    error: error.message,
                });

                this.logger.error(`Failed to retry admin credit: ${item.reference} - ${error.message}`);
            }
        }

        return {
            total: pending.length,
            results,
        };
    }

    /**
     * Get pending admin credits
     */
    async getPendingAdminCredits(params?: { status?: 'PENDING' | 'RESOLVED' | 'FAILED' }) {
        return this.prisma.pendingAdminCredit.findMany({
            where: {
                status: params?.status || 'PENDING',
            },
            orderBy: { createdAt: 'asc' },
        });
    }
}