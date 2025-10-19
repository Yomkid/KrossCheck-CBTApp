// src/billing/billing.controller.ts
import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
    constructor(private readonly billingService: BillingService) { }

    @Get('overview')
    async getBillingOverview(@Req() req: any) {
        const userId = req.user.id;
        const orgId = req.user.orgId;

        return this.billingService.getBillingOverview(userId, orgId);
    }

    @Get('stats')
    async getBillingStats(@Req() req: any) {
        const orgId = req.user.orgId;

        return this.billingService.getBillingStats(orgId);
    }
}