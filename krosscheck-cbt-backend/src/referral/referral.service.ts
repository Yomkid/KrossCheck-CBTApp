import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TransactionCategory, User } from '@prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';
import { WalletService } from 'src/wallet/wallet.service';

type ReferrerRole = 'REGULAR' | 'AGENT';

export interface CreateReferralCommissionRuleDto {
    serviceKey: string;
    referrerRole: ReferrerRole;
    commissionValue: number;
}

export interface UpdateReferralCommissionRuleDto {
    commissionValue?: number;
    isActive?: boolean;
}

@Injectable()
export class ReferralService {
    private readonly frontendUrl: string;

    constructor(
        private readonly prisma: PrismaService,
        private readonly wallet: WalletService,
    ) {
        this.frontendUrl = (process.env.FRONTEND_URL || '').replace(/\/$/, '');

        if (!this.frontendUrl) {
            throw new Error('FRONTEND_URL is not configured');
        }
    }

    /* =========================================================
       COMMISSION PROCESSING
    ========================================================= */

    async processCommission(params: {
        refereeId: string;
        serviceKey: string;
        sourceReference: string;
        grossAmount: number;
    }) {
        const referee = await this.prisma.user.findUnique({
            where: { id: params.refereeId },
        });

        if (!referee?.referredById) {
            return;
        }

        // Referral relationship expires after 12 months
        if (
            !referee.referralExpiresAt ||
            referee.referralExpiresAt < new Date()
        ) {
            return;
        }

        const agentProfile = await this.prisma.agentProfile.findUnique({
            where: {
                userId: referee.referredById,
            },
        });

        const role: ReferrerRole =
            agentProfile?.status === 'APPROVED'
                ? 'AGENT'
                : 'REGULAR';

        const rule = await this.prisma.referralCommissionRule.findUnique({
            where: {
                serviceKey_referrerRole: {
                    serviceKey: params.serviceKey,
                    referrerRole: role,
                },
            },
        });

        if (!rule?.isActive) {
            return;
        }

        const commissionEarned =
            (params.grossAmount * Number(rule.commissionValue)) / 100;

        try {
            await this.prisma.referralEarning.create({
                data: {
                    referrerId: referee.referredById,
                    refereeId: referee.id,
                    serviceKey: params.serviceKey,
                    sourceReference: params.sourceReference,
                    grossAmount: params.grossAmount,
                    commissionRate: rule.commissionValue,
                    commissionEarned,
                },
            });
        } catch (error) {
            // Prevent duplicate commissions for the same transaction
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                return;
            }

            throw error;
        }

        await this.wallet.credit({
            userId: referee.referredById,
            amount: commissionEarned,
            reference: `referral-${params.sourceReference}`,
            category: TransactionCategory.COMMISSION,
            narration: `Referral commission — ${params.serviceKey}`,
        });
    }

    /* =========================================================
       COMMISSION REVERSAL
    ========================================================= */

    async reverseCommission(sourceReference: string) {
        const earning = await this.prisma.referralEarning.findUnique({
            where: { sourceReference },
        });

        if (!earning || earning.status === 'REVERSED') {
            return;
        }

        await this.prisma.referralEarning.update({
            where: {
                sourceReference,
            },
            data: {
                status: 'REVERSED',
            },
        });

        try {
            await this.wallet.debit({
                userId: earning.referrerId,
                amount: Number(earning.commissionEarned),
                reference: `referral-reversal-${sourceReference}`,
                category: TransactionCategory.REFUND,
                narration: `Referral commission reversed — ${earning.serviceKey}`,
            });
        } catch {
            // Don't block the original refund if the commission
            // has already been withdrawn.
        }
    }

    /* =========================================================
       ADMIN — COMMISSION RULES
    ========================================================= */

    async listCommissionRules() {
        return this.prisma.referralCommissionRule.findMany({
            orderBy: [
                { serviceKey: 'asc' },
                { referrerRole: 'asc' },
            ],
        });
    }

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

    async updateCommissionRule(
        id: string,
        dto: UpdateReferralCommissionRuleDto,
    ) {
        return this.prisma.referralCommissionRule.update({
            where: { id },
            data: dto,
        });
    }

    /* =========================================================
       USER — REFERRAL LINK
    ========================================================= */

    async getOrCreateReferralLink(
        userId: string,
    ): Promise<{
        referralCode: string;
        link: string;
    }> {
        let user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Generate referral code only if the user doesn't have one
        if (!user.referralCode) {
            const code = await this.generateUniqueReferralCode(
                user.firstName,
            );

            user = await this.prisma.user.update({
                where: { id: userId },
                data: {
                    referralCode: code,
                },
            });
        }

        return {
            referralCode: user.referralCode!,
            link: `${this.frontendUrl}?ref=${encodeURIComponent(
                user.referralCode!,
            )}`,
        };
    }

    private async generateUniqueReferralCode(
        firstName?: string | null,
    ): Promise<string> {
        const base =
            (firstName || 'USER')
                .toUpperCase()
                .replace(/[^A-Z]/g, '')
                .slice(0, 5) || 'USER';

        for (let attempt = 0; attempt < 5; attempt++) {
            const candidate = `${base}${Math.floor(
                1000 + Math.random() * 9000,
            )}`;

            const exists = await this.prisma.user.findUnique({
                where: {
                    referralCode: candidate,
                },
            });

            if (!exists) {
                return candidate;
            }
        }

        // Extremely unlikely fallback
        return `USER${Date.now().toString().slice(-8)}`;
    }

    /* =========================================================
       USER — REFERRAL EARNINGS
    ========================================================= */

    async getMyEarnings(user: User) {
        const earnings =
            await this.prisma.referralEarning.findMany({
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


    async getMyDashboard(user: User) {
        const now = new Date();

        const [referrals, earnings] = await Promise.all([
            // Everyone registered under this user
            this.prisma.user.findMany({
                where: {
                    referredById: user.id,
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    createdAt: true,
                    referralExpiresAt: true,
                },
                orderBy: {
                    createdAt: 'desc',
                },
            }),

            // All referral earnings, including reversed ones
            this.prisma.referralEarning.findMany({
                where: {
                    referrerId: user.id,
                },
                orderBy: {
                    createdAt: 'desc',
                },
                include: {
                    referee: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
            }),
        ]);

        // Only commissions that are still valid
        const creditedEarnings = earnings.filter(
            (earning) => earning.status === 'CREDITED',
        );

        // Unique people who have generated at least one valid commission
        const paidRefereeIds = new Set(
            creditedEarnings.map((earning) => earning.refereeId),
        );

        const totalReferrals = referrals.length;
        const paidReferrals = paidRefereeIds.size;
        const pendingReferrals = referrals.filter(
            (referral) =>
                !paidRefereeIds.has(referral.id) &&
                (!referral.referralExpiresAt ||
                    referral.referralExpiresAt >= now),
        ).length;

        const expiredReferrals = referrals.filter(
            (referral) =>
                !paidRefereeIds.has(referral.id) &&
                referral.referralExpiresAt !== null &&
                referral.referralExpiresAt < now,
        ).length;

        const totalEarned = creditedEarnings.reduce(
            (sum, earning) =>
                sum + Number(earning.commissionEarned),
            0,
        );

        const totalTransactions = creditedEarnings.length;

        const conversionRate =
            totalReferrals > 0
                ? Number(
                    (
                        (paidReferrals / totalReferrals) *
                        100
                    ).toFixed(2),
                )
                : 0;

        // Build useful information for every referred user
        const referralList = referrals.map((referral) => {
            const referralEarnings = creditedEarnings.filter(
                (earning) => earning.refereeId === referral.id,
            );

            const earnedFromReferral = referralEarnings.reduce(
                (sum, earning) =>
                    sum + Number(earning.commissionEarned),
                0,
            );

            let status: 'REGISTERED' | 'PAID' | 'EXPIRED';

            if (paidRefereeIds.has(referral.id)) {
                status = 'PAID';
            } else if (
                referral.referralExpiresAt &&
                referral.referralExpiresAt < now
            ) {
                status = 'EXPIRED';
            } else {
                status = 'REGISTERED';
            }

            return {
                id: referral.id,
                firstName: referral.firstName,
                lastName: referral.lastName,
                joinedAt: referral.createdAt,
                referralExpiresAt: referral.referralExpiresAt,
                status,
                totalEarned: earnedFromReferral,
                totalTransactions: referralEarnings.length,
            };
        });

        return {
            stats: {
                totalReferrals,
                paidReferrals,
                pendingReferrals,
                expiredReferrals,
                conversionRate,
                totalEarned,
                totalTransactions,
            },

            referrals: referralList,

            recentEarnings: earnings.slice(0, 20).map((earning) => ({
                id: earning.id,
                refereeId: earning.refereeId,
                referee: earning.referee,
                serviceKey: earning.serviceKey,
                grossAmount: Number(earning.grossAmount),
                commissionRate: Number(earning.commissionRate),
                commissionEarned: Number(earning.commissionEarned),
                status: earning.status,
                createdAt: earning.createdAt,
            })),
        };
    }
}