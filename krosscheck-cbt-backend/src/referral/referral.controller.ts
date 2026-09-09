import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';

import { User } from '@prisma/client';

import { ReferralService } from './referral.service';

import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from 'src/auth/guards/permissions.guard';
import { Permissions } from 'src/auth/decorators/permissions.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import type {
    CreateReferralCommissionRuleDto,
    UpdateReferralCommissionRuleDto,
} from './referral.service';

@Controller('referral')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReferralController {
    constructor(
        private readonly referralService: ReferralService,
    ) { }

    /* =========================================================
       USER REFERRAL
    ========================================================= */

    @Get('my-link')
    async myLink(@CurrentUser() user: User) {
        return this.referralService.getOrCreateReferralLink(user.id);
    }

    @Get('my-earnings')
    async myEarnings(
        @CurrentUser() user: User,
    ) {
        return this.referralService.getMyEarnings(user);
    }

    @Get('my-dashboard')
    async myDashboard(
        @CurrentUser() user: User,
    ) {
        return this.referralService.getMyDashboard(user);
    }

    /* =========================================================
       ADMIN — COMMISSION RULES
    ========================================================= */

    @Get('admin/commission-rules')
    @Permissions('REFERRAL_MANAGE')
    async listCommissionRules() {
        return this.referralService.listCommissionRules();
    }

    @Post('admin/commission-rules')
    @Permissions('REFERRAL_MANAGE')
    async createCommissionRule(
        @Body() dto: CreateReferralCommissionRuleDto,
    ) {
        return this.referralService.createCommissionRule(dto);
    }

    @Patch('admin/commission-rules/:id')
    @Permissions('REFERRAL_MANAGE')
    async updateCommissionRule(
        @Param('id') id: string,
        @Body() dto: UpdateReferralCommissionRuleDto,
    ) {
        return this.referralService.updateCommissionRule(id, dto);
    }
}