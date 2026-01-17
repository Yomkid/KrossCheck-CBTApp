import { Controller, Get, Req, Query, Param, UseGuards, Post, Body, BadRequestException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FundWalletDto } from './dto/fund-wallet.dto';
import { WalletStatus } from '@prisma/client';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private walletService: WalletService) { }

  /** GET MY WALLET */
  @Get()
  async getMyWallet(@Req() req) {
    return this.walletService.getWallet(req.user.id);
  }


  @Post('fund')
  async fundWallet(
    @Req() req,
    @Body() dto: FundWalletDto,
  ) {
    return this.walletService.initializeWalletFunding(req.user.id, dto.amount, dto.callbackUrl);
  }

  
  /** GET PAGINATED TRANSACTIONS */
  @Get('transactions')
  async getTransactions(
    @Req() req,
    @Query('limit') limit = 10,
    @Query('page') page = 1,
  ) {
    const take = Number(limit);
    const skip = (Number(page) - 1) * take;

    return this.walletService.getPaginatedTransactions(req.user.id, take, skip);
  }

  /** GET SINGLE TRANSACTION BY ID OR REFERENCE */
  @Get('transactions/:id')
  async getTransaction(@Param('id') id: string) {
    return this.walletService.getTransactionById(id);
  }

  /** GET TODAY'S TOTAL DEBIT */
  @Get('today-debit')
  async getTodayDebit(@Req() req) {
    return this.walletService.getTodayDebit(req.user.id);
  }

  /** GET RECENT TRANSACTIONS (last X minutes) */
  @Get('recent')
  async getRecent(
    @Req() req,
    @Query('minutes') minutes = 5,
  ) {
    return this.walletService.getRecentTransactions(req.user.id, Number(minutes));
  }

  /** GET FAILED TRANSACTIONS (last X hours) */
  @Get('failed')
  async getFailed(
    @Req() req,
    @Query('hours') hours = 1,
  ) {
    return this.walletService.getFailedTransactions(req.user.id, Number(hours));
  }

  /** WALLET SUMMARY (Dashboard) */
  @Get('summary')
  async getSummary(@Req() req) {
    return this.walletService.getWalletSummary(req.user.id);
  }


  @Post('debug/unlock')
  @UseGuards(JwtAuthGuard)
  async unlockMyWallet(@Req() req) {
    if (process.env.NODE_ENV === 'production') {
      throw new BadRequestException('Not allowed in production');
    }

    const wallet = await this.walletService['prisma'].wallet.update({
      where: { userId: req.user.id },
      data: {
        status: WalletStatus.ACTIVE,
        lockReason: null,
        lockedAt: null,
      },
    });

    return {
      success: true,
      message: 'Wallet unlocked',
      wallet,
    };
  }

  // wallet.controller.ts
  @Post('debug/reset-for-testing')
  @UseGuards(JwtAuthGuard)
  async resetWalletForTesting(@Req() req) {
    if (process.env.NODE_ENV === 'production') {
      throw new BadRequestException('Not allowed in production');
    }

    // 1. Unlock wallet
    await this.walletService['prisma'].wallet.update({
      where: { userId: req.user.id },
      data: {
        status: 'ACTIVE',
        lockReason: null,
        lockedAt: null,
      },
    });

    // 2. Clear failed transactions
    const deleted = await this.walletService['prisma'].walletTransaction.deleteMany({
      where: {
        wallet: { userId: req.user.id },
        status: 'FAILED',
      },
    });

    return {
      success: true,
      message: 'Wallet reset for testing',
      clearedTransactions: deleted.count,
    };
  }

}
