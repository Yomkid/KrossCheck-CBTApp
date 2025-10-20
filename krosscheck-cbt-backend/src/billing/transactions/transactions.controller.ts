// src/billing/transactions/transactions.controller.ts
import {
  Controller,
  Get,
  Query,
  Req,
  Param,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { TransactionsService } from './transactions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@Controller('orgs/:orgId/transactions')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) { }

  // 📌 List transactions with filters
  @Get()
  // @Permissions('TRANSACTION_READ')
  async list(
    @Param('orgId') orgId: string,
    @Query() query: any,
    @Req() req: any
  ) {
    return this.transactionsService.list(orgId, query, req);
  }

  // 📌 Get transaction statistics
  @Get('stats')
  // @Permissions('TRANSACTION_STATS_VIEW')
  async getStats(
    @Param('orgId') orgId: string,
    @Query() query: any,
    @Req() req: any
  ) {
    return this.transactionsService.getStats(orgId, query, req);
  }

  // 📌 Export transactions to CSV
  @Get('export/csv')
  // @Permissions('TRANSACTION_EXPORT')
  async exportCsv(
    @Param('orgId') orgId: string,
    @Query() query: any,
    @Res() res: Response,
    @Req() req: any
  ) {
    const { data, filename } = await this.transactionsService.exportCsv(orgId, query, req);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(data);
  }

  // 📌 Export transactions to Excel
  @Get('export/xlsx')
  // @Permissions('TRANSACTION_EXPORT')
  async exportXlsx(
    @Param('orgId') orgId: string,
    @Query() query: any,
    @Res() res: Response,
    @Req() req: any
  ) {
    const { data, filename } = await this.transactionsService.exportXlsx(orgId, query, req);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(data);
  }

  // 📌 Get single transaction details
  @Get(':invoiceId')
  // @Permissions('TRANSACTION_READ')
  async getOne(
    @Param('orgId') orgId: string,
    @Param('invoiceId') invoiceId: string,
    @Req() req: any
  ) {
    return this.transactionsService.getOne(orgId, invoiceId, req);
  }
}