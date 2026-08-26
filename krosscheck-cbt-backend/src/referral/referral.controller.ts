import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { User } from '@prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

/* =========================================================
   DTO TYPES
========================================================= */

type ReferrerRole = 'REGULAR' | 'AGENT';

interface CreateReferralCommissionRuleDto {
  serviceKey: string;
  referrerRole: ReferrerRole;
  commissionValue: number;
}

interface UpdateReferralCommissionRuleDto {
  commissionValue?: number;
  isActive?: boolean;
}

/* =========================================================
   REFERRAL SERVICE
========================================================= */

@Injectable()
export class ReferralService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  /**
   * ADMIN: Get all commission rules
   */
  async listCommissionRules() {
    return this.prisma.referralCommissionRule.findMany({
      orderBy: [
        { serviceKey: 'asc' },
        { referrerRole: 'asc' },
      ],
    });
  }

  /**
   * ADMIN: Create commission rule
   */
  async createCommissionRule(
    dto: CreateReferralCommissionRuleDto,
  ) {
    return this.prisma.referralCommissionRule.create({
      data: {
        serviceKey: dto.serviceKey,
        referrerRole: dto.referrerRole,
        commissionValue: dto.commissionValue,
        commissionType: 'PERCENTAGE',
        isActive: true,
      },
    });
  }

  /**
   * ADMIN: Update commission rule
   */
  async updateCommissionRule(
    id: string,
    dto: UpdateReferralCommissionRuleDto,
  ) {
    return this.prisma.referralCommissionRule.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * USER: Get referral link
   */
  async getMyLink(user: User) {
    return {
      referralCode: user.referralCode,
      link: user.referralCode
        ? `https://krosscheckapp.com?ref=${user.referralCode}`
        : null,
    };
  }

  /**
   * USER: Get referral earnings
   */
  async getMyEarnings(user: User) {
    const earnings = await this.prisma.referralEarning.findMany({
      where: {
        referrerId: user.id,
        status: 'CREDITED',
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        referee: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const totalEarned = earnings.reduce(
      (sum, earning) =>
        sum + Number(earning.commissionEarned),
      0,
    );

    return {
      totalEarned,
      totalTransactions: earnings.length,
      earnings,
    };
  }
}

/* =========================================================
   REFERRAL CONTROLLER
========================================================= */

@Controller('referral')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReferralController {
  constructor(
    private readonly referralService: ReferralService,
  ) {}

  /* ============================
     USER REFERRAL ENDPOINTS
  ============================ */

  /**
   * GET /referral/my-link
   */
  @Get('my-link')
  async myLink(
    @CurrentUser() user: User,
  ) {
    return this.referralService.getMyLink(user);
  }

  /**
   * GET /referral/my-earnings
   */
  @Get('my-earnings')
  async myEarnings(
    @CurrentUser() user: User,
  ) {
    return this.referralService.getMyEarnings(user);
  }

  /* ============================
     ADMIN COMMISSION RULES
  ============================ */

  /**
   * GET /referral/admin/commission-rules
   */
  @Get('admin/commission-rules')
  @Permissions('REFERRAL_MANAGE')
  async listCommissionRules() {
    return this.referralService.listCommissionRules();
  }

  /**
   * POST /referral/admin/commission-rules
   */
  @Post('admin/commission-rules')
  @Permissions('REFERRAL_MANAGE')
  async createCommissionRule(
    @Body() dto: CreateReferralCommissionRuleDto,
  ) {
    return this.referralService.createCommissionRule(dto);
  }

  /**
   * PATCH /referral/admin/commission-rules/:id
   */
  @Patch('admin/commission-rules/:id')
  @Permissions('REFERRAL_MANAGE')
  async updateCommissionRule(
    @Param('id') id: string,
    @Body() dto: UpdateReferralCommissionRuleDto,
  ) {
    return this.referralService.updateCommissionRule(id, dto);
  }
}