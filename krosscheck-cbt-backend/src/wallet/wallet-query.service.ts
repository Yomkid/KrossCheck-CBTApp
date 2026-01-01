/* The `WalletQueryService` class in TypeScript provides methods to query wallet-related data such as
fetching wallet by user ID, getting today's debit amount, retrieving recent transactions within a
specified time frame, and fetching failed transactions within a specified time frame. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, TransactionStatus } from '@prisma/client';

@Injectable()
export class WalletQueryService {
    constructor(private prisma: PrismaService) { }

    async getWalletByUserId(userId: string) {
        const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
        if (!wallet) throw new NotFoundException('Wallet not found');
        return wallet;
    }

    async getTodayDebit(userId: string) {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);

        const result = await this.prisma.walletTransaction.aggregate({
            _sum: { amount: true },
            where: {
                wallet: { userId },
                type: 'DEBIT',
                status: TransactionStatus.PAID,
                createdAt: { gte: start, lte: end },
            },
        });

        return result._sum.amount || new Prisma.Decimal(0);
    }

    async getRecentTransactions(userId: string, minutes: number) {
        const since = new Date(Date.now() - minutes * 60 * 1000);
        return this.prisma.walletTransaction.findMany({
            where: {
                wallet: { userId },
                createdAt: { gte: since },
            },
        });
    }

    async getFailedTransactions(userId: string, hours: number) {
        const since = new Date(Date.now() - hours * 60 * 60 * 1000);
        return this.prisma.walletTransaction.findMany({
            where: {
                wallet: { userId },
                status: TransactionStatus.FAILED,
                createdAt: { gte: since },
            },
        });
    }

    async lockWallet(userId: string, reason: string) {
        return this.prisma.wallet.update({
            where: { userId },
            data: {
                status: 'SUSPENDED',
                lockReason: reason,
                lockedAt: new Date(),
            },
        });
    }


}
