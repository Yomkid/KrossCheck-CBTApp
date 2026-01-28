// wallet-reconciliation.controller.ts (FINAL VERSION)
import { 
  Controller, 
  Post, 
  Body, 
  UseGuards, 
  Get, 
  Query,
  BadRequestException,
} from '@nestjs/common';
import { WalletReconciliationService } from './wallet-reconciliation.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReconcileWalletDto, VerifyPaymentDto } from './dto/wallet-reconciliation.dto';
import { 
  ReconciliationResult, 
  BulkReconciliationResponse,
  ReconciliationReportResponse,
  ReconciledTransactionDetail 
} from './types/wallet-reconciliation.types';
// import { RolesGuard } from '../auth/guards/roles.guard'; // Uncomment if you have role guards
// import { Roles } from '../auth/decorators/roles.decorator'; // Uncomment if you have roles

@Controller('wallet/reconciliation')
@UseGuards(JwtAuthGuard)
export class WalletReconciliationController {
  constructor(
    private reconciliationService: WalletReconciliationService,
  ) {}

  /**
   * ADMIN ONLY: Verify and credit a single payment by reference
   * Use this when a customer reports their money didn't reflect
   * 
   * Example: POST /wallet/reconciliation/verify-payment
   * Body: { "reference": "xyz123abc456" }
   */
  @Post('verify-payment')
  // @UseGuards(RolesGuard)
  // @Roles('admin', 'super_admin')
  async verifyAndCreditPayment(
    @Body() dto: VerifyPaymentDto
  ): Promise<ReconciliationResult & { success: boolean }> {
    const result = await this.reconciliationService.reconcileSinglePayment(dto.reference);
    
    return {
      success: result.status === 'credited',
      ...result,
    };
  }

  /**
   * ADMIN ONLY: Bulk reconciliation for a date range
   * Use this to reconcile all failed webhooks in a period
   * 
   * Example: POST /wallet/reconciliation/bulk-reconcile
   * Body: {
   *   "fromDate": "2024-01-20T00:00:00Z",
   *   "toDate": "2024-01-27T23:59:59Z"
   * }
   */
  @Post('bulk-reconcile')
  // @UseGuards(RolesGuard)
  // @Roles('admin', 'super_admin')
  async bulkReconcile(
    @Body() dto: ReconcileWalletDto
  ): Promise<BulkReconciliationResponse & { success: boolean; message: string }> {
    if (!dto.fromDate || !dto.toDate) {
      throw new BadRequestException('fromDate and toDate are required for bulk reconciliation');
    }

    const fromDate = new Date(dto.fromDate);
    const toDate = new Date(dto.toDate);

    // Validate dates
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException('Invalid date format. Use ISO 8601 format (e.g., 2024-01-20T00:00:00Z)');
    }

    if (fromDate > toDate) {
      throw new BadRequestException('fromDate cannot be after toDate');
    }

    const result = await this.reconciliationService.reconcileByDateRange(fromDate, toDate);

    return {
      success: true,
      message: `Processed ${result.summary.total} wallet funding transactions`,
      ...result,
    };
  }

  /**
   * ADMIN ONLY: Get reconciliation report
   * Shows statistics about reconciled vs normal transactions
   * 
   * Example: GET /wallet/reconciliation/report?fromDate=2024-01-20&toDate=2024-01-27
   */
  @Get('report')
  // @UseGuards(RolesGuard)
  // @Roles('admin', 'super_admin')
  async getReport(
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ): Promise<ReconciliationReportResponse> {
    const from = fromDate ? new Date(fromDate) : undefined;
    const to = toDate ? new Date(toDate) : undefined;

    return this.reconciliationService.getReconciliationReport(from, to);
  }

  /**
   * ADMIN ONLY: Get list of all reconciled transactions
   * Shows details of transactions that were manually reconciled
   * 
   * Example: GET /wallet/reconciliation/reconciled-list?limit=50&page=1
   */
  @Get('reconciled-list')
  // @UseGuards(RolesGuard)
  // @Roles('admin', 'super_admin')
  async getReconciledList(
    @Query('limit') limit = '50',
    @Query('page') page = '1',
  ): Promise<{
    transactions: ReconciledTransactionDetail[];
    pagination: {
      page: number;
      limit: number;
      total: number;
    };
  }> {
    const take = parseInt(limit, 10);
    const currentPage = parseInt(page, 10);
    const skip = (currentPage - 1) * take;

    const transactions = await this.reconciliationService.getReconciledTransactions(take, skip);

    return {
      transactions,
      pagination: {
        page: currentPage,
        limit: take,
        total: transactions.length,
      },
    };
  }

  /**
   * DEV/STAGING ONLY: Manual verification endpoint for testing
   * This bypasses admin authentication for testing purposes
   * 
   * Example: POST /wallet/reconciliation/dev/verify
   * Body: { "reference": "test_reference" }
   */
  @Post('dev/verify')
  async devVerifyPayment(
    @Body() dto: VerifyPaymentDto
  ): Promise<ReconciliationResult & { success: boolean; environment: string }> {
    if (process.env.NODE_ENV === 'production') {
      throw new BadRequestException('Not allowed in production');
    }

    const result = await this.reconciliationService.reconcileSinglePayment(dto.reference);
    
    return {
      success: result.status === 'credited',
      environment: process.env.NODE_ENV || 'development',
      ...result,
    };
  }

  /**
   * DEV/STAGING ONLY: Bulk reconciliation for testing
   */
  @Post('dev/bulk-reconcile')
  async devBulkReconcile(
    @Body() dto: ReconcileWalletDto
  ): Promise<BulkReconciliationResponse & { success: boolean; environment: string; message: string }> {
    if (process.env.NODE_ENV === 'production') {
      throw new BadRequestException('Not allowed in production');
    }

    if (!dto.fromDate || !dto.toDate) {
      throw new BadRequestException('fromDate and toDate are required');
    }

    const fromDate = new Date(dto.fromDate);
    const toDate = new Date(dto.toDate);

    const result = await this.reconciliationService.reconcileByDateRange(fromDate, toDate);

    return {
      success: true,
      environment: process.env.NODE_ENV || 'development',
      message: `Processed ${result.summary.total} wallet funding transactions`,
      ...result,
    };
  }
}