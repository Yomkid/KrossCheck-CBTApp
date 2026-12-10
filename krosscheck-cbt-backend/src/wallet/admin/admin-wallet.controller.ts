// admin-wallet.controller.ts
import {
    Controller,
    Get,
    Post,
    Put,
    Body,
    Param,
    Query,
    UseGuards,
    Req,
    Res,
    BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AdminWalletService } from './admin-wallet.service';
import { AdminManualOperationsService } from './admin-manual-operations.service';
import { AdminTransactionExportService } from './admin-transaction-export.service';
import { TransactionStatus, TransactionCategory, WalletStatus } from '@prisma/client';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';

@Controller('admin/wallet')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('SYSTEM_ADMIN')
// @UseGuards(JwtAuthGuard, RolesGuard)
export class AdminWalletController {
    constructor(
        private adminWalletService: AdminWalletService,
        private manualOpsService: AdminManualOperationsService,
        private exportService: AdminTransactionExportService,
    ) { }

    /* ============================================
       DASHBOARD & OVERVIEW
    ============================================ */

    /**
     * GET /admin/wallet/dashboard
     * Admin dashboard overview with key metrics
     */
    @Get('dashboard')
    // @Roles('admin', 'super_admin')
    async getDashboard() {
        return this.adminWalletService.getDashboardOverview();
    }

    /**
     * GET /admin/wallet/recent-transactions
     * Get recent transactions across all users
     */
    @Get('recent-transactions')
    // @Roles('admin', 'super_admin')
    async getRecentTransactions(@Query('limit') limit?: string) {
        const limitNum = limit ? parseInt(limit, 10) : 20;
        return this.adminWalletService.getRecentTransactions(limitNum);
    }

    /**
     * GET /admin/wallet/wallets
     * Get all wallets with filters
     */
    @Get('wallets')
    // @Roles('admin', 'super_admin')
    async getWallets(
        @Query('status') status?: WalletStatus,
        @Query('minBalance') minBalance?: string,
        @Query('maxBalance') maxBalance?: string,
        @Query('limit') limit?: string,
        @Query('skip') skip?: string,
    ) {
        return this.adminWalletService.getWallets({
            status,
            minBalance: minBalance ? parseFloat(minBalance) : undefined,
            maxBalance: maxBalance ? parseFloat(maxBalance) : undefined,
            limit: limit ? parseInt(limit, 10) : undefined,
            skip: skip ? parseInt(skip, 10) : undefined,
        });
    }

    /* ============================================
       USER SEARCH & MANAGEMENT
    ============================================ */

    /**
     * GET /admin/wallet/search-users?q=email
     * Search users by email, phone, or wallet ID
     */
    @Get('search-users')
    // @Roles('admin', 'super_admin')
    async searchUsers(@Query('q') query: string) {
        if (!query || query.length < 2) {
            throw new BadRequestException('Search query must be at least 2 characters');
        }
        return this.adminWalletService.searchUsers(query);
    }

    /**
     * GET /admin/wallet/user/:userId
     * Get user wallet details with full information
     */
    @Get('user/:userId')
    // @Roles('admin', 'super_admin')
    async getUserWallet(@Param('userId') userId: string) {
        return this.adminWalletService.getUserWalletDetails(userId);
    }

    /**
     * GET /admin/wallet/user/:userId/transactions
     * Get user's transaction history
     */
    @Get('user/:userId/transactions')
    // @Roles('admin', 'super_admin')
    async getUserTransactions(
        @Param('userId') userId: string,
        @Query('limit') limit?: string,
        @Query('skip') skip?: string,
        @Query('status') status?: TransactionStatus,
        @Query('type') type?: 'CREDIT' | 'DEBIT',
        @Query('category') category?: TransactionCategory,
    ) {
        return this.adminWalletService.getUserTransactionHistory(userId, {
            limit: limit ? parseInt(limit, 10) : undefined,
            skip: skip ? parseInt(skip, 10) : undefined,
            status,
            type,
            category,
        });
    }

    /* ============================================
       WALLET MANAGEMENT ACTIONS
    ============================================ */

    /**
     * POST /admin/wallet/user/:userId/lock
     * Lock/suspend a user's wallet
     */
    @Post('user/:userId/lock')
    // @Roles('admin', 'super_admin')
    async lockWallet(
        @Param('userId') userId: string,
        @Body() body: { reason: string },
        @Req() req,
    ) {
        if (!body.reason || body.reason.trim().length < 10) {
            throw new BadRequestException('Reason must be at least 10 characters');
        }

        const wallet = await this.adminWalletService.lockWallet(
            userId,
            body.reason,
            req.user.id,
        );

        return {
            success: true,
            message: 'Wallet locked successfully',
            wallet: {
                id: wallet.id,
                status: wallet.status,
                lockReason: wallet.lockReason,
                lockedAt: wallet.lockedAt,
            },
        };
    }

    /**
     * POST /admin/wallet/user/:userId/unlock
     * Unlock/activate a user's wallet
     */
    @Post('user/:userId/unlock')
    // @Roles('admin', 'super_admin')
    async unlockWallet(@Param('userId') userId: string, @Req() req) {
        const wallet = await this.adminWalletService.unlockWallet(userId, req.user.id);

        return {
            success: true,
            message: 'Wallet unlocked successfully',
            wallet: {
                id: wallet.id,
                status: wallet.status,
            },
        };
    }

    /**
     * PUT /admin/wallet/user/:userId/limits
     * Update wallet limits
     */
    @Put('user/:userId/limits')
    // @Roles('admin', 'super_admin')
    async updateLimits(
        @Param('userId') userId: string,
        @Body()
        body: {
            maxBalance?: number;
            maxTransaction?: number;
            dailyLimit?: number;
        },
        @Req() req,
    ) {
        const wallet = await this.adminWalletService.updateWalletLimits(
            userId,
            body,
            req.user.id,
        );

        return {
            success: true,
            message: 'Wallet limits updated successfully',
            limits: {
                maxBalance: wallet.maxBalance.toNumber(),
                maxTransaction: wallet.maxTransaction.toNumber(),
                dailyLimit: wallet.dailyLimit.toNumber(),
            },
        };
    }

    /* ============================================
       MANUAL OPERATIONS
    ============================================ */

    /**
     * POST /admin/wallet/user/:userId/credit
     * Manually credit a user's wallet
     */
    @Post('user/:userId/credit')
    // @Roles('admin', 'super_admin')
    async manualCredit(
        @Param('userId') userId: string,
        @Body()
        body: {
            amount: number;
            reason: string;
            category?: TransactionCategory;
            sendNotification?: boolean;
        },
        @Req() req,
    ) {
        return this.manualOpsService.manualCredit({
            userId,
            amount: body.amount,
            reason: body.reason,
            adminId: req.user.id,
            category: body.category,
            sendNotification: body.sendNotification,
        });
    }

    /**
     * POST /admin/wallet/user/:userId/debit
     * Manually debit a user's wallet
     */
    @Post('user/:userId/debit')
    // @Roles('admin', 'super_admin')
    async manualDebit(
        @Param('userId') userId: string,
        @Body()
        body: {
            amount: number;
            reason: string;
            category?: TransactionCategory;
            sendNotification?: boolean;
        },
        @Req() req,
    ) {
        return this.manualOpsService.manualDebit({
            userId,
            amount: body.amount,
            reason: body.reason,
            adminId: req.user.id,
            category: body.category,
            sendNotification: body.sendNotification,
        });
    }

    /**
     * POST /admin/wallet/transaction/:transactionId/reverse
     * Reverse a transaction
     */
    @Post('transaction/:transactionId/reverse')
    // @Roles('admin', 'super_admin')
    async reverseTransaction(
        @Param('transactionId') transactionId: string,
        @Body() body: { reason: string },
        @Req() req,
    ) {
        return this.manualOpsService.reverseTransaction({
            transactionId,
            reason: body.reason,
            adminId: req.user.id,
        });
    }

    /* ============================================
       TRANSACTION MANAGEMENT & EXPORT
    ============================================ */

    /**
     * GET /admin/wallet/transactions
     * Get all transactions with filters
     */
    @Get('transactions')
    // @Roles('admin', 'super_admin')
    async getTransactions(
        @Query('userId') userId?: string,
        @Query('status') status?: TransactionStatus,
        @Query('type') type?: 'CREDIT' | 'DEBIT',
        @Query('category') category?: TransactionCategory,
        @Query('reference') reference?: string,
        @Query('minAmount') minAmount?: string,
        @Query('maxAmount') maxAmount?: string,
        @Query('fromDate') fromDate?: string,
        @Query('toDate') toDate?: string,
        @Query('limit') limit?: string,
        @Query('skip') skip?: string,
    ) {
        return this.exportService.getTransactions({
            userId,
            status,
            type,
            category,
            reference,
            minAmount: minAmount ? parseFloat(minAmount) : undefined,
            maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
            fromDate: fromDate ? new Date(fromDate) : undefined,
            toDate: toDate ? new Date(toDate) : undefined,
            limit: limit ? parseInt(limit, 10) : undefined,
            skip: skip ? parseInt(skip, 10) : undefined,
        });
    }

    /**
     * GET /admin/wallet/transactions/search?q=query
     * Search transactions
     */
    @Get('transactions/search')
    // @Roles('admin', 'super_admin')
    async searchTransactions(
        @Query('q') query: string,
        @Query('limit') limit?: string,
    ) {
        if (!query || query.length < 2) {
            throw new BadRequestException('Search query must be at least 2 characters');
        }

        return this.exportService.searchTransactions(
            query,
            limit ? parseInt(limit, 10) : undefined,
        );
    }

    /**
     * GET /admin/wallet/transactions/export
     * Export transactions to CSV
     */
    @Get('transactions/export')
    // @Roles('admin', 'super_admin')
    async exportTransactions(
        @Res({ passthrough: false }) res: Response,
        @Query('userId') userId?: string,
        @Query('toDate') toDate?: string,
        @Query('status') status?: TransactionStatus,
        @Query('type') type?: 'CREDIT' | 'DEBIT',
        @Query('category') category?: TransactionCategory,
        @Query('fromDate') fromDate?: string,
    ): Promise<void> {
        const csv = await this.exportService.exportToCSV({
            userId,
            status,
            type,
            category,
            fromDate: fromDate ? new Date(fromDate) : undefined,
            toDate: toDate ? new Date(toDate) : undefined,
        });

        const filename = `transactions-${new Date().toISOString().split('T')[0]}.csv`;

        res.header('Content-Type', 'text/csv');
        res.header('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    }

    /* ============================================
       REPORTS & ANALYTICS
    ============================================ */

    /**
     * GET /admin/wallet/statistics
     * Get transaction statistics
     */
    @Get('statistics')
    // @Roles('admin', 'super_admin')
    async getStatistics(
        @Query('fromDate') fromDate?: string,
        @Query('toDate') toDate?: string,
        @Query('userId') userId?: string,
    ) {
        return this.exportService.getTransactionStatistics({
            fromDate: fromDate ? new Date(fromDate) : undefined,
            toDate: toDate ? new Date(toDate) : undefined,
            userId,
        });
    }

    /**
     * GET /admin/wallet/reports/daily?date=2024-01-27
     * Get daily transaction report
     */
    @Get('reports/daily')
    // @Roles('admin', 'super_admin')
    async getDailyReport(@Query('date') date?: string) {
        const reportDate = date ? new Date(date) : new Date();
        return this.exportService.getDailyReport(reportDate);
    }

    /**
     * GET /admin/wallet/reports/monthly?year=2024&month=1
     * Get monthly transaction report
     */
    @Get('reports/monthly')
    // @Roles('admin', 'super_admin')
    async getMonthlyReport(
        @Query('year') year?: string,
        @Query('month') month?: string,
    ) {
        const reportYear = year ? parseInt(year, 10) : new Date().getFullYear();
        const reportMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;

        return this.exportService.getMonthlyReport(reportYear, reportMonth);
    }

    /* ============================================
       AUDIT LOGS
    ============================================ */

    /**
     * GET /admin/wallet/audit-logs
     * Get admin action audit logs
     */
    @Get('audit-logs')
    // @Roles('admin', 'super_admin')
    async getAuditLogs(
        @Query('adminId') adminId?: string,
        @Query('action') action?: string,
        @Query('entityType') entityType?: string,
        @Query('limit') limit?: string,
        @Query('skip') skip?: string,
    ) {
        return this.manualOpsService.getAdminAuditLogs({
            adminId,
            action,
            entityType,
            limit: limit ? parseInt(limit, 10) : undefined,
            skip: skip ? parseInt(skip, 10) : undefined,
        });
    }
}