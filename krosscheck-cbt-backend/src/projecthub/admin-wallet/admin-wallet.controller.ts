import { SYSTEM_ADMIN_PERMISSION } from '../../config/system-permissions.config';
// /src/admin-wallet/admin-wallet.controller.ts

import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AdminWalletService } from './admin-wallet.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@Controller('admin/wallet')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions(SYSTEM_ADMIN_PERMISSION) // ✅ Only system admin can access
export class AdminWalletController {
  constructor(private adminWalletService: AdminWalletService) {}

  /**
   * Get admin wallet summary
   */
  @Get('summary')
  async getAdminWalletSummary() {
    return this.adminWalletService.getAdminWalletSummary();
  }

  /**
   * Get admin transactions
   */
  @Get('transactions')
  async getAdminTransactions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('type') type?: 'CREDIT' | 'DEBIT',
    @Query('category') category?: string,
  ) {
    return this.adminWalletService.getAdminTransactions({
      page: page || 1,
      limit: limit || 20,
      type,
      category,
    });
  }

  /**
   * Retry pending admin credits
   */
  @Post('retry-pending')
  async retryPendingAdminCredits() {
    return this.adminWalletService.retryPendingAdminCredits();
  }

  /**
   * Get pending admin credits
   */
  @Get('pending')
  async getPendingAdminCredits(
    @Query('status') status?: 'PENDING' | 'RESOLVED' | 'FAILED',
  ) {
    return this.adminWalletService.getPendingAdminCredits({ status });
  }
}