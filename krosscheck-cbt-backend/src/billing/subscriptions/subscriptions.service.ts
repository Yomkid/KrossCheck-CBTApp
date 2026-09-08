import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { Cron, CronExpression } from '@nestjs/schedule';

import { PrismaService } from '../../prisma/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

export interface AccessCheckResult {
    hasAccess: boolean;
    reason: string;
    requiresSubscription: boolean;
}

export interface SubscriptionResponse {
    message: string;
    subscription: any;
    invoice: any;
    payment: any;
    accessGranted?: string;
}

interface BillingAdminActionContext {
    adminUserId: string;
    ipAddress?: string;
    userAgent?: string;
}

@Injectable()
export class SubscriptionsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly paymentsService: PaymentsService,
        private readonly auditLogsService: AuditLogsService,
    ) { }

    // ============================================================
    // HELPERS
    // ============================================================

    /**
     * Generate invoice number.
     *
     * Format:
     * INV-YYYY-0001
     */
    private async generateInvoiceNumber(): Promise<string> {
        const year = new Date().getFullYear();

        const lastInvoice = await this.prisma.invoice.findFirst({
            where: {
                invoiceNumber: {
                    startsWith: `INV-${year}-`,
                },
            },

            orderBy: {
                createdAt: 'desc',
            },

            select: {
                invoiceNumber: true,
            },
        });

        let sequence = 1;

        if (lastInvoice?.invoiceNumber) {
            const match =
                lastInvoice.invoiceNumber.match(
                    /INV-(\d+)-(\d+)/,
                );

            if (match?.[2]) {
                sequence =
                    parseInt(match[2], 10) + 1;
            }
        }

        return `INV-${year}-${sequence
            .toString()
            .padStart(4, '0')}`;
    }

    /**
     * Return the email that should be used
     * when initializing payment.
     */
    private async getBillingEmail(
        userId?: string,
        orgId?: string,
    ): Promise<string> {
        if (userId) {
            const user =
                await this.prisma.user.findUnique({
                    where: {
                        id: userId,
                    },

                    select: {
                        email: true,
                    },
                });

            if (!user) {
                throw new BadRequestException(
                    'User not found',
                );
            }

            return user.email;
        }

        if (orgId) {
            const org =
                await this.prisma.organization.findUnique({
                    where: {
                        id: orgId,
                    },

                    select: {
                        id: true,
                        slug: true,
                    },
                });

            if (!org) {
                throw new BadRequestException(
                    'Organization not found',
                );
            }

            return `${org.slug || org.id
                }@krosscheckapp.com`;
        }

        throw new BadRequestException(
            'User or organization is required',
        );
    }

    /**
     * Calculate subscription expiry from
     * the plan billing cycle.
     *
     * This uses billing-cycle semantics instead
     * of checking plan codes such as PRO/PREMIUM.
     */
    private calculateEndDate(
        billingCycle?: string | null,
        isFree = false,
        fromDate: Date = new Date(),
    ): Date {
        const start =
            new Date(fromDate);

        if (isFree) {
            const end =
                new Date(start);

            end.setFullYear(
                end.getFullYear() + 10,
            );

            return end;
        }

        const cycle =
            billingCycle
                ?.trim()
                .toLowerCase() ||
            'monthly';

        const end =
            new Date(start);

        switch (cycle) {
            case 'daily':
            case 'day':
                end.setDate(
                    end.getDate() + 1,
                );
                break;

            case 'weekly':
            case 'week':
                end.setDate(
                    end.getDate() + 7,
                );
                break;

            case 'quarterly':
            case 'quarter':
                end.setMonth(
                    end.getMonth() + 3,
                );
                break;

            case 'yearly':
            case 'annual':
            case 'annually':
            case 'year':
                end.setFullYear(
                    end.getFullYear() + 1,
                );
                break;

            case 'monthly':
            case 'month':
            default:
                end.setMonth(
                    end.getMonth() + 1,
                );
                break;
        }

        return end;
    }

    /**
     * Checks whether an ACTIVE subscription
     * exists for an exact sector + plan.
     *
     * No plan-code assumptions.
     */
    private async hasExactSectorSubscription(
        params: {
            userId?: string;
            orgId?: string;
            sectorId: string;
            planId: string;
        },
    ) {
        const {
            userId,
            orgId,
            sectorId,
            planId,
        } = params;

        return this.prisma.subscription.findFirst({
            where: {
                ...(userId
                    ? { userId }
                    : { orgId }),

                sectorId,
                planId,

                status: 'ACTIVE',

                endDate: {
                    gt: new Date(),
                },
            },

            include: {
                plan: true,
                sector: true,
            },
        });
    }

    /**
     * Checks whether the owner has a
     * general subscription to the EXACT plan
     * required by the sector.
     *
     * This replaces logic such as:
     *
     * if planCode === PRO || PREMIUM
     *
     * A general subscription only grants
     * access when its planId matches the
     * sector.requiredPlanId.
     */
    private async hasExactGeneralPlanSubscription(
        params: {
            userId?: string;
            orgId?: string;
            planId: string;
        },
    ) {
        const {
            userId,
            orgId,
            planId,
        } = params;

        return this.prisma.subscription.findFirst({
            where: {
                ...(userId
                    ? { userId }
                    : { orgId }),

                sectorId: null,
                planId,

                status: 'ACTIVE',

                endDate: {
                    gt: new Date(),
                },
            },

            include: {
                plan: true,
            },
        });
    }

    // ============================================================
    // CREATE SECTOR / ORGANIZATION SUBSCRIPTION
    // ============================================================

    async createSubscription(options: {
        orgId?: string;
        userId?: string;
        planId: string;
        sectorId?: string;
    }): Promise<SubscriptionResponse> {
        try {
            console.log(
                '🚀 Creating subscription:',
                options,
            );

            const {
                orgId,
                userId,
                sectorId,
            } = options;

            let effectivePlanId =
                options.planId;

            // --------------------------------------------------------
            // Validate owner
            // --------------------------------------------------------

            if (!userId && !orgId) {
                throw new BadRequestException(
                    'Either userId or orgId is required',
                );
            }

            if (userId && orgId) {
                throw new BadRequestException(
                    'Subscription must belong to either a user or an organization, not both',
                );
            }

            const userEmail =
                await this.getBillingEmail(
                    userId,
                    orgId,
                );

            // --------------------------------------------------------
            // SECTOR SUBSCRIPTION
            // --------------------------------------------------------

            let sector:
                | Awaited<
                    ReturnType<
                        typeof this.prisma.sector.findUnique
                    >
                >
                | null = null;

            let plan: any = null;

            if (sectorId) {
                const sectorWithPlan =
                    await this.prisma.sector.findUnique({
                        where: {
                            id: sectorId,
                        },

                        include: {
                            requiredPlan: true,

                            _count: {
                                select: {
                                    sectorExams: true,
                                },
                            },
                        },
                    });

                if (!sectorWithPlan) {
                    throw new BadRequestException(
                        'Sector not found',
                    );
                }

                sector = sectorWithPlan;

                /*
                 * IMPORTANT:
                 *
                 * The database decides which plan
                 * the sector uses.
                 *
                 * We do NOT check:
                 * - PRO
                 * - PREMIUM
                 * - FREE
                 * - ENTERPRISE
                 * etc.
                 */

                if (
                    sectorWithPlan.isPremium ||
                    sectorWithPlan.isRestricted
                ) {
                    if (
                        !sectorWithPlan.requiredPlanId ||
                        !sectorWithPlan.requiredPlan
                    ) {
                        throw new BadRequestException(
                            'This sector requires a subscription but no plan has been assigned to it',
                        );
                    }
                }

                /*
                 * If a required plan exists,
                 * derive the plan from the sector.
                 *
                 * Do not trust the frontend for price/plan.
                 */
                if (
                    sectorWithPlan.requiredPlanId &&
                    sectorWithPlan.requiredPlan
                ) {
                    effectivePlanId =
                        sectorWithPlan.requiredPlanId;

                    plan =
                        sectorWithPlan.requiredPlan;

                    /*
                     * Reject stale/manipulated frontend requests.
                     */
                    if (
                        options.planId !==
                        sectorWithPlan.requiredPlanId
                    ) {
                        throw new BadRequestException(
                            `This sector requires the "${sectorWithPlan.requiredPlan.name}" plan`,
                        );
                    }
                } else {
                    /*
                     * A normal free sector does not
                     * need a subscription.
                     */
                    if (
                        !sectorWithPlan.isPremium &&
                        !sectorWithPlan.isRestricted
                    ) {
                        throw new BadRequestException(
                            'This sector does not require a subscription',
                        );
                    }
                }
            }

            // --------------------------------------------------------
            // NON-SECTOR PLAN
            // --------------------------------------------------------

            if (!plan) {
                plan =
                    await this.prisma.plan.findUnique({
                        where: {
                            id: effectivePlanId,
                        },

                        include: {
                            subscriptionProduct: true,
                            planEntitlements: true,
                        },
                    });
            }

            if (!plan) {
                throw new BadRequestException(
                    'Plan not found',
                );
            }

            if (plan.isActive === false) {
                throw new BadRequestException(
                    'This subscription plan is currently inactive',
                );
            }

            // --------------------------------------------------------
            // CHECK ACTIVE SUBSCRIPTION
            // --------------------------------------------------------

            if (sectorId) {
                const existingSectorSub =
                    await this.prisma.subscription.findFirst({
                        where: {
                            ...(userId
                                ? { userId }
                                : { orgId }),

                            sectorId,

                            /*
                             * Exact plan relationship.
                             */
                            planId:
                                effectivePlanId,

                            status: 'ACTIVE',

                            endDate: {
                                gt: new Date(),
                            },
                        },
                    });

                if (existingSectorSub) {
                    throw new BadRequestException(
                        'You already have an active subscription for this sector',
                    );
                }
            } else {
                const existingGeneralSub =
                    await this.prisma.subscription.findFirst({
                        where: {
                            ...(userId
                                ? { userId }
                                : { orgId }),

                            planId:
                                effectivePlanId,

                            sectorId: null,

                            status: 'ACTIVE',

                            endDate: {
                                gt: new Date(),
                            },
                        },
                    });

                if (existingGeneralSub) {
                    throw new BadRequestException(
                        'There is already an active subscription for this plan',
                    );
                }
            }

            // --------------------------------------------------------
            // FREE / PAID
            // --------------------------------------------------------

            const isFreePlan =
                Number(plan.price) === 0;

            // --------------------------------------------------------
            // REUSE PENDING SUBSCRIPTION
            // --------------------------------------------------------

            const pendingSubscription =
                await this.prisma.subscription.findFirst({
                    where: {
                        ...(userId
                            ? { userId }
                            : { orgId }),

                        planId:
                            effectivePlanId,

                        sectorId:
                            sectorId ?? null,

                        status: 'PENDING',
                    },

                    include: {
                        invoices: {
                            where: {
                                status: 'PENDING',
                            },

                            orderBy: {
                                createdAt: 'desc',
                            },

                            take: 1,
                        },
                    },

                    orderBy: {
                        createdAt: 'desc',
                    },
                });

            if (
                pendingSubscription &&
                pendingSubscription.invoices.length >
                0
            ) {
                const existingInvoice =
                    pendingSubscription.invoices[0];

                console.log(
                    '♻️ Reusing pending subscription',
                    {
                        subscriptionId:
                            pendingSubscription.id,

                        planId:
                            effectivePlanId,

                        sectorId:
                            sectorId ?? null,

                        invoiceId:
                            existingInvoice.id,

                        invoiceNumber:
                            existingInvoice.invoiceNumber,
                    },
                );

                const entityId =
                    userId || orgId;

                if (!entityId) {
                    throw new BadRequestException(
                        'User or organization ID is required',
                    );
                }

                const paymentInit =
                    await this.paymentsService.initializePayment(
                        existingInvoice.id,
                        entityId,
                        userEmail,
                    );

                return {
                    message:
                        'Existing pending subscription found. Continue payment.',

                    subscription:
                        pendingSubscription,

                    invoice:
                        existingInvoice,

                    payment:
                        paymentInit,
                };
            }

            // --------------------------------------------------------
            // CREATE SUBSCRIPTION
            // --------------------------------------------------------

            const subscription =
                await this.prisma.subscription.create({
                    data: {
                        orgId,
                        userId,

                        /*
                         * IMPORTANT:
                         * this is the DB-derived plan ID
                         * for sector subscriptions.
                         */
                        planId:
                            effectivePlanId,

                        sectorId:
                            sectorId ?? null,

                        startDate:
                            new Date(),

                        endDate:
                            this.calculateEndDate(
                                plan.billingCycle,
                                isFreePlan,
                            ),

                        status:
                            isFreePlan
                                ? 'ACTIVE'
                                : 'PENDING',
                    },
                });

            console.log(
                '✅ Subscription created:',
                {
                    id: subscription.id,
                    userId:
                        subscription.userId,
                    orgId:
                        subscription.orgId,
                    sectorId:
                        subscription.sectorId,
                    planId:
                        subscription.planId,
                    status:
                        subscription.status,
                },
            );

            // --------------------------------------------------------
            // CREATE INVOICE
            // --------------------------------------------------------

            const invoiceNumber =
                await this.generateInvoiceNumber();

            const invoice =
                await this.prisma.invoice.create({
                    data: {
                        subscriptionId:
                            subscription.id,

                        invoiceNumber,

                        /*
                         * Price comes from the exact plan
                         * selected by the backend.
                         */
                        amount:
                            plan.price,

                        currency: 'NGN',

                        dueDate:
                            new Date(),

                        status:
                            isFreePlan
                                ? 'PAID'
                                : 'PENDING',

                        paidAt:
                            isFreePlan
                                ? new Date()
                                : null,
                    },
                });

            console.log(
                '✅ Invoice created:',
                {
                    invoiceId:
                        invoice.id,

                    invoiceNumber:
                        invoice.invoiceNumber,

                    planId:
                        effectivePlanId,

                    amount:
                        invoice.amount,
                },
            );

            // --------------------------------------------------------
            // FREE
            // --------------------------------------------------------

            if (isFreePlan) {
                if (sectorId) {
                    await this.updateSectorSubscriberCount(
                        sectorId,
                    );
                }

                return {
                    message:
                        'Subscription activated successfully',

                    subscription,
                    invoice,
                    payment: null,

                    accessGranted:
                        sectorId
                            ? 'sector'
                            : 'plan',
                };
            }

            // --------------------------------------------------------
            // PAID
            // --------------------------------------------------------

            const entityId =
                userId || orgId;

            if (!entityId) {
                throw new BadRequestException(
                    'User or organization ID is required',
                );
            }

            console.log(
                '💰 Initializing payment:',
                {
                    invoiceId:
                        invoice.id,

                    sectorId:
                        sectorId ?? null,

                    planId:
                        effectivePlanId,

                    amount:
                        plan.price,
                },
            );

            const paymentInit =
                await this.paymentsService.initializePayment(
                    invoice.id,
                    entityId,
                    userEmail,
                );

            return {
                message:
                    'Subscription created. Proceed to payment.',

                subscription,
                invoice,

                payment:
                    paymentInit,
            };
        } catch (error) {
            console.error(
                '❌ Subscription creation failed:',
                error,
            );

            throw error;
        }
    }

    // ============================================================
    // CHECK SECTOR ACCESS
    // ============================================================

    async checkAccess({
        userId,
        orgId,
        sectorId,
    }: {
        userId?: string;
        orgId?: string;
        sectorId: string;
    }): Promise<AccessCheckResult> {
        const sector =
            await this.prisma.sector.findUnique({
                where: {
                    id: sectorId,
                },

                include: {
                    requiredPlan: true,
                },
            });

        if (!sector) {
            throw new NotFoundException(
                'Sector not found',
            );
        }

        // --------------------------------------------------------
        // FREE PUBLIC SECTOR
        // --------------------------------------------------------

        if (
            !sector.isPremium &&
            !sector.isRestricted
        ) {
            return {
                hasAccess: true,

                reason:
                    'Sector is free and accessible',

                requiresSubscription:
                    false,
            };
        }

        // --------------------------------------------------------
        // SUBSCRIPTION-BASED SECTOR MUST HAVE PLAN
        // --------------------------------------------------------

        if (
            !sector.requiredPlanId ||
            !sector.requiredPlan
        ) {
            return {
                hasAccess: false,

                reason:
                    'This sector requires a subscription but no plan has been configured',

                requiresSubscription:
                    true,
            };
        }

        const requiredPlanId =
            sector.requiredPlanId;

        // --------------------------------------------------------
        // USER ACCESS
        // --------------------------------------------------------

        if (userId) {
            /*
             * 1. Direct sector subscription
             *
             * MUST match both:
             * sectorId + requiredPlanId
             */
            const directUserSub =
                await this.hasExactSectorSubscription(
                    {
                        userId,
                        sectorId,
                        planId:
                            requiredPlanId,
                    },
                );

            if (directUserSub) {
                return {
                    hasAccess: true,

                    reason:
                        `You are subscribed to this sector with ${directUserSub.plan.name}`,

                    requiresSubscription:
                        false,
                };
            }

            /*
             * 2. General subscription
             *
             * A general plan subscription can
             * grant sector access ONLY when the
             * plan ID exactly matches the plan
             * required by the sector.
             *
             * No PRO/PREMIUM check.
             */
            const generalUserSub =
                await this.hasExactGeneralPlanSubscription(
                    {
                        userId,

                        planId:
                            requiredPlanId,
                    },
                );

            if (generalUserSub) {
                return {
                    hasAccess: true,

                    reason:
                        `Access granted through your ${generalUserSub.plan.name} subscription`,

                    requiresSubscription:
                        false,
                };
            }
        }

        // --------------------------------------------------------
        // ORGANIZATION ACCESS
        // --------------------------------------------------------

        if (orgId && userId) {
            /*
             * Do not trust orgId alone.
             * Verify the user is actually a member.
             */
            const membership =
                await this.prisma.membership.findFirst({
                    where: {
                        userId,
                        orgId,

                        status:
                            'ACTIVE',
                    },
                });

            if (membership) {
                /*
                 * Direct organization sector subscription.
                 */
                const directOrgSub =
                    await this.hasExactSectorSubscription(
                        {
                            orgId,

                            sectorId,

                            planId:
                                requiredPlanId,
                        },
                    );

                if (directOrgSub) {
                    return {
                        hasAccess: true,

                        reason:
                            `Your organization is subscribed to this sector with ${directOrgSub.plan.name}`,

                        requiresSubscription:
                            false,
                    };
                }

                /*
                 * General organization subscription
                 * to the EXACT plan required.
                 */
                const generalOrgSub =
                    await this.hasExactGeneralPlanSubscription(
                        {
                            orgId,

                            planId:
                                requiredPlanId,
                        },
                    );

                if (generalOrgSub) {
                    return {
                        hasAccess: true,

                        reason:
                            `Access granted through your organization's ${generalOrgSub.plan.name} subscription`,

                        requiresSubscription:
                            false,
                    };
                }
            }
        }

        // --------------------------------------------------------
        // NO MATCH
        // --------------------------------------------------------

        return {
            hasAccess: false,

            reason:
                `This sector requires the ${sector.requiredPlan.name} plan`,

            requiresSubscription:
                true,
        };
    }

    // ============================================================
    // USER SUBSCRIPTIONS
    // ============================================================

    async getUserSubscriptions(
        userId?: string,
        orgId?: string,
    ) {
        const [
            userSubscriptions,
            orgSubscriptions,
        ] = await Promise.all([
            userId
                ? this.prisma.subscription.findMany({
                    where: {
                        userId,

                        status:
                            'ACTIVE',

                        endDate: {
                            gt: new Date(),
                        },
                    },

                    include: {
                        plan: {
                            include: {
                                subscriptionProduct:
                                    true,

                                planEntitlements:
                                    true,
                            },
                        },

                        sector: {
                            include: {
                                requiredPlan:
                                    true,
                            },
                        },

                        invoices: {
                            where: {
                                status:
                                    'PAID',
                            },

                            orderBy: {
                                paidAt:
                                    'desc',
                            },

                            take: 1,
                        },
                    },

                    orderBy: {
                        createdAt:
                            'desc',
                    },
                })
                : [],

            orgId && userId
                ? this.prisma.subscription.findMany({
                    where: {
                        orgId,

                        status:
                            'ACTIVE',

                        endDate: {
                            gt: new Date(),
                        },
                    },

                    include: {
                        plan: {
                            include: {
                                subscriptionProduct:
                                    true,

                                planEntitlements:
                                    true,
                            },
                        },

                        sector: {
                            include: {
                                requiredPlan:
                                    true,
                            },
                        },

                        org: true,

                        invoices: {
                            where: {
                                status:
                                    'PAID',
                            },

                            orderBy: {
                                paidAt:
                                    'desc',
                            },

                            take: 1,
                        },
                    },

                    orderBy: {
                        createdAt:
                            'desc',
                    },
                })
                : [],
        ]);

        return {
            userSubscriptions,
            orgSubscriptions,

            allSubscriptions: [
                ...userSubscriptions,
                ...orgSubscriptions,
            ],
        };
    }

    // ============================================================
    // RECOMMENDED PLAN
    // ============================================================

    /**
     * There is no longer any:
     *
     * code: PREMIUM
     * code: PRO
     * code: FREE
     *
     * The sector itself determines its plan.
     */
    async getRecommendedPlan(
        sectorId: string,
    ) {
        const sector =
            await this.prisma.sector.findUnique({
                where: {
                    id: sectorId,
                },

                include: {
                    requiredPlan: {
                        include: {
                            subscriptionProduct:
                                true,

                            planEntitlements:
                                true,
                        },
                    },
                },
            });

        if (!sector) {
            throw new NotFoundException(
                'Sector not found',
            );
        }

        if (
            sector.isPremium ||
            sector.isRestricted
        ) {
            if (
                !sector.requiredPlanId ||
                !sector.requiredPlan
            ) {
                throw new BadRequestException(
                    'No subscription plan has been assigned to this sector',
                );
            }

            return sector.requiredPlan;
        }

        /*
         * Public/free sectors require
         * no subscription.
         */
        return null;
    }

    // ============================================================
    // ADMIN BILLING OVERVIEW
    // ============================================================

    async getAdminBillingOverview() {
        const now = new Date();

        const startOfMonth = new Date(
            now.getFullYear(),
            now.getMonth(),
            1,
        );

        const startOfNextMonth = new Date(
            now.getFullYear(),
            now.getMonth() + 1,
            1,
        );

        const sevenDaysFromNow = new Date(now);

        sevenDaysFromNow.setDate(
            sevenDaysFromNow.getDate() + 7,
        );

        // ==========================================================
        // COUNTS
        // ==========================================================

        const [
            totalSubscriptions,

            activeSubscriptions,

            pendingSubscriptions,

            expiredSubscriptions,

            activeUserSubscriptions,

            activeOrgSubscriptions,

            expiringSoon,

            newSubscriptionsThisMonth,

            totalUsersWithSubscriptions,

            totalOrgsWithSubscriptions,
        ] = await Promise.all([
            // All subscriptions
            this.prisma.subscription.count(),

            // Active subscriptions
            this.prisma.subscription.count({
                where: {
                    status: 'ACTIVE',

                    endDate: {
                        gt: now,
                    },
                },
            }),

            // Pending subscriptions
            this.prisma.subscription.count({
                where: {
                    status: 'PENDING',
                },
            }),

            // Expired subscriptions
            this.prisma.subscription.count({
                where: {
                    OR: [
                        {
                            status: 'EXPIRED',
                        },

                        {
                            endDate: {
                                lte: now,
                            },
                        },
                    ],
                },
            }),

            // Active user subscriptions
            this.prisma.subscription.count({
                where: {
                    userId: {
                        not: null,
                    },

                    status: 'ACTIVE',

                    endDate: {
                        gt: now,
                    },
                },
            }),

            // Active organization subscriptions
            this.prisma.subscription.count({
                where: {
                    orgId: {
                        not: null,
                    },

                    status: 'ACTIVE',

                    endDate: {
                        gt: now,
                    },
                },
            }),

            // Expiring within 7 days
            this.prisma.subscription.count({
                where: {
                    status: 'ACTIVE',

                    endDate: {
                        gt: now,
                        lte: sevenDaysFromNow,
                    },
                },
            }),

            // New subscriptions this month
            this.prisma.subscription.count({
                where: {
                    createdAt: {
                        gte: startOfMonth,
                        lt: startOfNextMonth,
                    },
                },
            }),

            // Unique user subscribers
            this.prisma.subscription.findMany({
                where: {
                    userId: {
                        not: null,
                    },
                },

                select: {
                    userId: true,
                },

                distinct: [
                    'userId',
                ],
            }),

            // Unique organization subscribers
            this.prisma.subscription.findMany({
                where: {
                    orgId: {
                        not: null,
                    },
                },

                select: {
                    orgId: true,
                },

                distinct: [
                    'orgId',
                ],
            }),
        ]);

        // ==========================================================
        // REVENUE
        // ==========================================================

        const [
            allPaidInvoices,
            paidInvoicesThisMonth,
            pendingInvoices,
        ] = await Promise.all([
            this.prisma.invoice.aggregate({
                where: {
                    status: 'PAID',
                },

                _sum: {
                    amount: true,
                },

                _count: {
                    id: true,
                },
            }),

            this.prisma.invoice.aggregate({
                where: {
                    status: 'PAID',

                    paidAt: {
                        gte: startOfMonth,
                        lt: startOfNextMonth,
                    },
                },

                _sum: {
                    amount: true,
                },

                _count: {
                    id: true,
                },
            }),

            this.prisma.invoice.aggregate({
                where: {
                    status: 'PENDING',
                },

                _sum: {
                    amount: true,
                },

                _count: {
                    id: true,
                },
            }),
        ]);

        // ==========================================================
        // RECENT SUBSCRIPTIONS
        // ==========================================================

        const recentSubscriptions =
            await this.prisma.subscription.findMany({
                take: 8,

                orderBy: {
                    createdAt: 'desc',
                },

                include: {
                    plan: {
                        include: {
                            subscriptionProduct:
                                true,
                        },
                    },

                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },

                    org: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },

                    sector: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },

                    invoices: {
                        orderBy: {
                            createdAt: 'desc',
                        },

                        take: 1,
                    },
                },
            });

        // ==========================================================
        // RECENT INVOICES
        // ==========================================================

        const recentInvoices =
            await this.prisma.invoice.findMany({
                take: 8,

                orderBy: {
                    createdAt: 'desc',
                },

                include: {
                    subscription: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true,
                                    email: true,
                                },
                            },

                            org: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                },
                            },

                            plan: {
                                include: {
                                    subscriptionProduct:
                                        true,
                                },
                            },
                        },
                    },
                },
            });

        // ==========================================================
        // SUBSCRIPTION STATUS BREAKDOWN
        // ==========================================================

        const subscriptionStatusBreakdown =
            await this.prisma.subscription.groupBy({
                by: [
                    'status',
                ],

                _count: {
                    _all: true,
                },
            });

        // ==========================================================
        // TOP PLANS
        // ==========================================================

        const planSubscriptionCounts =
            await this.prisma.subscription.groupBy({
                by: [
                    'planId',
                ],

                _count: {
                    planId: true,
                },

                orderBy: {
                    _count: {
                        planId: 'desc',
                    },
                },

                take: 5,
            });

        const topPlanIds =
            planSubscriptionCounts.map(
                (item) =>
                    item.planId,
            );

        const topPlans =
            topPlanIds.length > 0
                ? await this.prisma.plan.findMany({
                    where: {
                        id: {
                            in: topPlanIds,
                        },
                    },

                    include: {
                        subscriptionProduct:
                            true,
                    },
                })
                : [];

        const planCountMap =
            new Map(
                planSubscriptionCounts.map(
                    (item) => [
                        item.planId,
                        item._count.planId,
                    ],
                ),
            );

        const formattedTopPlans =
            topPlans
                .map(
                    (plan) => ({
                        id: plan.id,

                        name: plan.name,

                        code: plan.code,

                        price: plan.price,

                        billingCycle:
                            plan.billingCycle,

                        product:
                            plan.subscriptionProduct,

                        subscriptionCount:
                            planCountMap.get(
                                plan.id,
                            ) || 0,
                    }),
                )
                .sort(
                    (a, b) =>
                        b.subscriptionCount -
                        a.subscriptionCount,
                );

        // ==========================================================
        // TOTAL UNIQUE SUBSCRIBERS
        // ==========================================================

        const userSubscriberCount =
            totalUsersWithSubscriptions.length;

        const orgSubscriberCount =
            totalOrgsWithSubscriptions.length;

        const totalSubscribers =
            userSubscriberCount +
            orgSubscriberCount;

        // ==========================================================
        // RESPONSE
        // ==========================================================

        return {
            generatedAt:
                now.toISOString(),

            subscribers: {
                total:
                    totalSubscribers,

                users:
                    userSubscriberCount,

                organizations:
                    orgSubscriberCount,
            },

            subscriptions: {
                total:
                    totalSubscriptions,

                active:
                    activeSubscriptions,

                pending:
                    pendingSubscriptions,

                expired:
                    expiredSubscriptions,

                activeUsers:
                    activeUserSubscriptions,

                activeOrganizations:
                    activeOrgSubscriptions,

                expiringSoon,

                newThisMonth:
                    newSubscriptionsThisMonth,
            },

            revenue: {
                total: Number(
                    allPaidInvoices._sum.amount ||
                    0,
                ),

                thisMonth: Number(
                    paidInvoicesThisMonth
                        ._sum.amount || 0,
                ),

                pending: Number(
                    pendingInvoices
                        ._sum.amount || 0,
                ),

                paidInvoiceCount:
                    allPaidInvoices._count.id,

                paidInvoicesThisMonth:
                    paidInvoicesThisMonth
                        ._count.id,

                pendingInvoiceCount:
                    pendingInvoices._count.id,
            },

            statusBreakdown:
                subscriptionStatusBreakdown.map(
                    (item) => ({
                        status:
                            item.status,

                        count:
                            item._count._all,
                    }),
                ),

            topPlans:
                formattedTopPlans,

            recentSubscriptions,

            recentInvoices,
        };
    }

    // ============================================================
    // LIST SUBSCRIPTIONS
    // ============================================================

    async findAll() {
        return this.prisma.subscription.findMany({
            include: {
                plan: {
                    include: {
                        subscriptionProduct:
                            true,

                        planEntitlements:
                            true,
                    },
                },

                sector: {
                    include: {
                        requiredPlan:
                            true,
                    },
                },

                org: true,
                user: true,
                invoices: true,
            },

            orderBy: {
                createdAt:
                    'desc',
            },
        });
    }

    // ============================================================
    // GET ONE
    // ============================================================

    async findOne(id: string) {
        const subscription =
            await this.prisma.subscription.findUnique({
                where: {
                    id,
                },

                include: {
                    plan: {
                        include: {
                            subscriptionProduct:
                                true,

                            planEntitlements:
                                true,
                        },
                    },

                    sector: {
                        include: {
                            requiredPlan:
                                true,
                        },
                    },

                    org: true,
                    user: true,
                    invoices: true,
                },
            });

        if (!subscription) {
            throw new NotFoundException(
                'Subscription not found',
            );
        }

        return subscription;
    }

    // ============================================================
    // SECTOR SUBSCRIBER COUNT
    // ============================================================

    private async updateSectorSubscriberCount(
        sectorId: string,
    ): Promise<void> {
        const subscriberCount =
            await this.prisma.subscription.count({
                where: {
                    sectorId,

                    status:
                        'ACTIVE',

                    endDate: {
                        gt: new Date(),
                    },
                },
            });

        await this.prisma.sector.update({
            where: {
                id: sectorId,
            },

            data: {
                subscriberCount,
            },
        });
    }

    // ============================================================
    // GENERIC PRODUCT SUBSCRIPTION
    // ============================================================

    /**
     * Generic product subscription.
     *
     * This remains product-driven and
     * contains ZERO plan-code assumptions.
     */
    async subscribeToProductPlan(params: {
        userId?: string;
        orgId?: string;
        planId: string;
        resourceType?: string;
        resourceId?: string;
    }): Promise<SubscriptionResponse> {
        const {
            userId,
            orgId,
            planId,
            resourceType,
            resourceId,
        } = params;

        if (!userId && !orgId) {
            throw new BadRequestException(
                'Either userId or orgId is required',
            );
        }

        if (userId && orgId) {
            throw new BadRequestException(
                'Subscription must belong to either a user or organization, not both',
            );
        }

        const plan =
            await this.prisma.plan.findUnique({
                where: {
                    id: planId,
                },

                include: {
                    subscriptionProduct:
                        true,

                    planEntitlements:
                        true,
                },
            });

        if (!plan) {
            throw new BadRequestException(
                'Plan not found',
            );
        }

        if (!plan.isActive) {
            throw new BadRequestException(
                'This plan is inactive',
            );
        }

        if (!plan.subscriptionProduct) {
            throw new BadRequestException(
                'Plan is not attached to a subscription product',
            );
        }

        if (
            !plan.subscriptionProduct.isActive
        ) {
            throw new BadRequestException(
                'Subscription product is inactive',
            );
        }

        const existing =
            await this.prisma.subscription.findFirst({
                where: {
                    ...(userId
                        ? { userId }
                        : { orgId }),

                    plan: {
                        subscriptionProductId:
                            plan.subscriptionProductId,
                    },

                    resourceType:
                        resourceType ?? null,

                    resourceId:
                        resourceId ?? null,

                    status:
                        'ACTIVE',

                    endDate: {
                        gt: new Date(),
                    },
                },
            });

        if (existing) {
            throw new BadRequestException(
                `An active subscription already exists for ${plan.subscriptionProduct.name}`,
            );
        }

        const isFreePlan =
            Number(plan.price) === 0;

        const pendingSubscription =
            await this.prisma.subscription.findFirst({
                where: {
                    ...(userId
                        ? { userId }
                        : { orgId }),

                    planId,

                    resourceType:
                        resourceType ?? null,

                    resourceId:
                        resourceId ?? null,

                    status:
                        'PENDING',
                },

                include: {
                    invoices: {
                        where: {
                            status:
                                'PENDING',
                        },

                        orderBy: {
                            createdAt:
                                'desc',
                        },

                        take: 1,
                    },
                },

                orderBy: {
                    createdAt:
                        'desc',
                },
            });

        if (
            pendingSubscription &&
            pendingSubscription.invoices.length >
            0
        ) {
            const invoice =
                pendingSubscription.invoices[0];

            const entityId =
                userId || orgId;

            if (!entityId) {
                throw new BadRequestException(
                    'User or organization ID is required',
                );
            }

            const userEmail =
                await this.getBillingEmail(
                    userId,
                    orgId,
                );

            const paymentInit =
                await this.paymentsService.initializePayment(
                    invoice.id,
                    entityId,
                    userEmail,
                );

            return {
                message:
                    'Existing pending subscription found. Continue payment.',

                subscription:
                    pendingSubscription,

                invoice,

                payment:
                    paymentInit,
            };
        }

        const subscription =
            await this.prisma.subscription.create({
                data: {
                    userId,
                    orgId,

                    planId,

                    resourceType:
                        resourceType ?? null,

                    resourceId:
                        resourceId ?? null,

                    startDate:
                        new Date(),

                    endDate:
                        this.calculateEndDate(
                            plan.billingCycle,
                            isFreePlan,
                        ),

                    status:
                        isFreePlan
                            ? 'ACTIVE'
                            : 'PENDING',
                },
            });

        const invoiceNumber =
            await this.generateInvoiceNumber();

        const invoice =
            await this.prisma.invoice.create({
                data: {
                    subscriptionId:
                        subscription.id,

                    invoiceNumber,

                    amount:
                        plan.price,

                    currency:
                        'NGN',

                    dueDate:
                        new Date(),

                    status:
                        isFreePlan
                            ? 'PAID'
                            : 'PENDING',

                    paidAt:
                        isFreePlan
                            ? new Date()
                            : null,
                },
            });

        if (isFreePlan) {
            return {
                message:
                    'Subscription activated successfully',

                subscription,
                invoice,
                payment: null,
            };
        }

        const entityId =
            userId || orgId;

        if (!entityId) {
            throw new BadRequestException(
                'User or organization ID is required',
            );
        }

        const userEmail =
            await this.getBillingEmail(
                userId,
                orgId,
            );

        const paymentInit =
            await this.paymentsService.initializePayment(
                invoice.id,
                entityId,
                userEmail,
            );

        return {
            message:
                'Subscription created. Proceed to payment.',

            subscription,
            invoice,

            payment:
                paymentInit,
        };
    }

    // ============================================================
    // EXPIRE LAPSED SUBSCRIPTIONS
    // ============================================================

    @Cron(
        CronExpression.EVERY_DAY_AT_MIDNIGHT,
    )
    async expireLapsedSubscriptions() {
        const result =
            await this.prisma.subscription.updateMany({
                where: {
                    status:
                        'ACTIVE',

                    endDate: {
                        lte: new Date(),
                    },
                },

                data: {
                    status:
                        'EXPIRED',
                },
            });

        if (result.count > 0) {
            console.log(
                `Expired ${result.count} lapsed subscription(s).`,
            );
        }
    }


    // ============================================================
    // ADMIN - SUBSCRIBERS
    // ============================================================

    async getAdminSubscribers(params?: {
        search?: string;
        type?: 'user' | 'org';
        status?: string;
        page?: number;
        limit?: number;
    }) {
        const page = Math.max(params?.page || 1, 1);
        const limit = Math.min(Math.max(params?.limit || 20, 1), 100);

        const skip = (page - 1) * limit;

        const search = params?.search?.trim();

        // ==========================================================
        // USER SUBSCRIBERS
        // ==========================================================

        const userWhere: any = {
            userId: {
                not: null,
            },
        };

        if (params?.status) {
            userWhere.status = params.status;
        }

        if (search) {
            userWhere.user = {
                OR: [
                    {
                        firstName: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                    {
                        lastName: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                    {
                        email: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                ],
            };
        }

        // ==========================================================
        // ORGANIZATION SUBSCRIBERS
        // ==========================================================

        const orgWhere: any = {
            orgId: {
                not: null,
            },
        };

        if (params?.status) {
            orgWhere.status = params.status;
        }

        if (search) {
            orgWhere.org = {
                OR: [
                    {
                        name: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                    {
                        slug: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                ],
            };
        }

        // ==========================================================
        // LOAD SUBSCRIPTIONS
        // ==========================================================

        const includeUsers =
            !params?.type ||
            params.type === 'user';

        const includeOrgs =
            !params?.type ||
            params.type === 'org';

        const [
            userSubscriptions,
            orgSubscriptions,
        ] = await Promise.all([
            includeUsers
                ? this.prisma.subscription.findMany({
                    where: userWhere,

                    include: {
                        user: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true,
                                createdAt: true,
                            },
                        },

                        plan: {
                            include: {
                                subscriptionProduct: true,
                            },
                        },

                        invoices: {
                            where: {
                                status: 'PAID',
                            },

                            select: {
                                amount: true,
                            },
                        },
                    },

                    orderBy: {
                        createdAt: 'desc',
                    },
                })
                : [],

            includeOrgs
                ? this.prisma.subscription.findMany({
                    where: orgWhere,

                    include: {
                        org: {
                            select: {
                                id: true,
                                name: true,
                                slug: true,
                                createdAt: true,
                            },
                        },

                        plan: {
                            include: {
                                subscriptionProduct: true,
                            },
                        },

                        invoices: {
                            where: {
                                status: 'PAID',
                            },

                            select: {
                                amount: true,
                            },
                        },
                    },

                    orderBy: {
                        createdAt: 'desc',
                    },
                })
                : [],
        ]);

        // ==========================================================
        // GROUP USER SUBSCRIBERS
        // ==========================================================

        const userMap = new Map<string, any>();

        for (const subscription of userSubscriptions) {
            if (!subscription.user) continue;

            const userId = subscription.user.id;

            if (!userMap.has(userId)) {
                userMap.set(userId, {
                    id: userId,
                    type: 'USER',

                    name:
                        [
                            subscription.user.firstName,
                            subscription.user.lastName,
                        ]
                            .filter(Boolean)
                            .join(' ') ||
                        subscription.user.email,

                    email:
                        subscription.user.email,

                    slug: null,

                    joinedAt:
                        subscription.user.createdAt,

                    subscriptionCount: 0,
                    activeSubscriptions: 0,
                    pendingSubscriptions: 0,
                    expiredSubscriptions: 0,

                    totalPaid: 0,

                    latestSubscriptionAt:
                        subscription.createdAt,

                    subscriptions: [],
                });
            }

            const subscriber =
                userMap.get(userId);

            subscriber.subscriptionCount += 1;

            if (subscription.status === 'ACTIVE') {
                subscriber.activeSubscriptions += 1;
            }

            if (subscription.status === 'PENDING') {
                subscriber.pendingSubscriptions += 1;
            }

            if (subscription.status === 'EXPIRED') {
                subscriber.expiredSubscriptions += 1;
            }

            for (const invoice of subscription.invoices) {
                subscriber.totalPaid +=
                    Number(invoice.amount || 0);
            }

            if (
                new Date(subscription.createdAt).getTime() >
                new Date(subscriber.latestSubscriptionAt).getTime()
            ) {
                subscriber.latestSubscriptionAt =
                    subscription.createdAt;
            }

            subscriber.subscriptions.push({
                id: subscription.id,
                status: subscription.status,
                startDate: subscription.startDate,
                endDate: subscription.endDate,

                plan: subscription.plan,
            });
        }

        // ==========================================================
        // GROUP ORGANIZATION SUBSCRIBERS
        // ==========================================================

        const orgMap = new Map<string, any>();

        for (const subscription of orgSubscriptions) {
            if (!subscription.org) continue;

            const orgId = subscription.org.id;

            if (!orgMap.has(orgId)) {
                orgMap.set(orgId, {
                    id: orgId,
                    type: 'ORGANIZATION',

                    name:
                        subscription.org.name,

                    email: null,

                    slug:
                        subscription.org.slug,

                    joinedAt:
                        subscription.org.createdAt,

                    subscriptionCount: 0,
                    activeSubscriptions: 0,
                    pendingSubscriptions: 0,
                    expiredSubscriptions: 0,

                    totalPaid: 0,

                    latestSubscriptionAt:
                        subscription.createdAt,

                    subscriptions: [],
                });
            }

            const subscriber =
                orgMap.get(orgId);

            subscriber.subscriptionCount += 1;

            if (subscription.status === 'ACTIVE') {
                subscriber.activeSubscriptions += 1;
            }

            if (subscription.status === 'PENDING') {
                subscriber.pendingSubscriptions += 1;
            }

            if (subscription.status === 'EXPIRED') {
                subscriber.expiredSubscriptions += 1;
            }

            for (const invoice of subscription.invoices) {
                subscriber.totalPaid +=
                    Number(invoice.amount || 0);
            }

            if (
                new Date(subscription.createdAt).getTime() >
                new Date(subscriber.latestSubscriptionAt).getTime()
            ) {
                subscriber.latestSubscriptionAt =
                    subscription.createdAt;
            }

            subscriber.subscriptions.push({
                id: subscription.id,
                status: subscription.status,
                startDate: subscription.startDate,
                endDate: subscription.endDate,

                plan: subscription.plan,
            });
        }

        // ==========================================================
        // MERGE + PAGINATE
        // ==========================================================

        const allSubscribers = [
            ...Array.from(userMap.values()),
            ...Array.from(orgMap.values()),
        ].sort(
            (a, b) =>
                new Date(b.latestSubscriptionAt).getTime() -
                new Date(a.latestSubscriptionAt).getTime(),
        );

        const total = allSubscribers.length;

        const paginated =
            allSubscribers.slice(
                skip,
                skip + limit,
            );

        return {
            data: paginated,

            pagination: {
                page,
                limit,
                total,

                totalPages:
                    Math.ceil(total / limit),
            },
        };
    }


    // ============================================================
    // ADMIN - SUBSCRIPTIONS
    // ============================================================

    async getAdminSubscriptions(params?: {
        search?: string;
        status?: string;
        planId?: string;
        productId?: string;
        type?: 'user' | 'org';
        expiringSoon?: boolean;
        page?: number;
        limit?: number;
    }) {
        const page = Math.max(params?.page || 1, 1);

        const limit = Math.min(
            Math.max(params?.limit || 20, 1),
            100,
        );

        const skip =
            (page - 1) * limit;

        const now =
            new Date();

        const sevenDaysFromNow =
            new Date();

        sevenDaysFromNow.setDate(
            sevenDaysFromNow.getDate() + 7,
        );

        const where: any = {};

        // ==========================================================
        // STATUS
        // ==========================================================

        if (params?.status) {
            where.status =
                params.status;
        }

        // ==========================================================
        // OWNER TYPE
        // ==========================================================

        if (params?.type === 'user') {
            where.userId = {
                not: null,
            };
        }

        if (params?.type === 'org') {
            where.orgId = {
                not: null,
            };
        }

        // ==========================================================
        // PLAN
        // ==========================================================

        if (params?.planId) {
            where.planId =
                params.planId;
        }

        // ==========================================================
        // PRODUCT
        // ==========================================================

        if (params?.productId) {
            where.plan = {
                subscriptionProductId:
                    params.productId,
            };
        }

        // ==========================================================
        // EXPIRING SOON
        // ==========================================================

        if (params?.expiringSoon) {
            where.status =
                'ACTIVE';

            where.endDate = {
                gt: now,
                lte: sevenDaysFromNow,
            };
        }

        // ==========================================================
        // SEARCH
        // ==========================================================

        if (params?.search?.trim()) {
            const search =
                params.search.trim();

            where.OR = [
                {
                    user: {
                        firstName: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    user: {
                        lastName: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    user: {
                        email: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    org: {
                        name: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    org: {
                        slug: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    plan: {
                        name: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    plan: {
                        code: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    sector: {
                        name: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },
            ];
        }

        // ==========================================================
        // QUERY
        // ==========================================================

        const [
            subscriptions,
            total,
        ] = await Promise.all([
            this.prisma.subscription.findMany({
                where,

                skip,
                take: limit,

                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },

                    org: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },

                    plan: {
                        include: {
                            subscriptionProduct:
                                true,
                        },
                    },

                    sector: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },

                    invoices: {
                        orderBy: {
                            createdAt: 'desc',
                        },

                        take: 1,
                    },
                },

                orderBy: {
                    createdAt: 'desc',
                },
            }),

            this.prisma.subscription.count({
                where,
            }),
        ]);

        return {
            data: subscriptions,

            pagination: {
                page,
                limit,
                total,

                totalPages:
                    Math.ceil(total / limit),
            },
        };
    }

    // ============================================================
    // ADMIN - INVOICES
    // ============================================================

    async getAdminInvoices(params?: {
        search?: string;
        status?: string;
        planId?: string;
        productId?: string;
        type?: 'user' | 'org';
        page?: number;
        limit?: number;
    }) {
        const page = Math.max(params?.page || 1, 1);
        const limit = Math.min(
            Math.max(params?.limit || 20, 1),
            100,
        );

        const skip = (page - 1) * limit;

        const where: any = {};

        // ----------------------------------------------------------
        // STATUS
        // ----------------------------------------------------------

        if (params?.status) {
            where.status = params.status;
        }

        // ----------------------------------------------------------
        // OWNER TYPE
        // ----------------------------------------------------------

        if (params?.type === 'user') {
            where.subscription = {
                userId: {
                    not: null,
                },
            };
        }

        if (params?.type === 'org') {
            where.subscription = {
                orgId: {
                    not: null,
                },
            };
        }

        // ----------------------------------------------------------
        // PLAN
        // ----------------------------------------------------------

        if (params?.planId) {
            where.subscription = {
                ...(where.subscription || {}),

                planId: params.planId,
            };
        }

        // ----------------------------------------------------------
        // PRODUCT
        // ----------------------------------------------------------

        if (params?.productId) {
            where.subscription = {
                ...(where.subscription || {}),

                plan: {
                    subscriptionProductId:
                        params.productId,
                },
            };
        }

        // ----------------------------------------------------------
        // SEARCH
        // ----------------------------------------------------------

        if (params?.search?.trim()) {
            const search = params.search.trim();

            where.OR = [
                {
                    invoiceNumber: {
                        contains: search,
                        mode: 'insensitive',
                    },
                },

                {
                    subscription: {
                        user: {
                            firstName: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    },
                },

                {
                    subscription: {
                        user: {
                            lastName: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    },
                },

                {
                    subscription: {
                        user: {
                            email: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    },
                },

                {
                    subscription: {
                        org: {
                            name: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    },
                },

                {
                    subscription: {
                        plan: {
                            name: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    },
                },

                {
                    payment: {
                        some: {
                            reference: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        },
                    },
                },
            ];
        }

        // ----------------------------------------------------------
        // QUERY
        // ----------------------------------------------------------

        const [
            invoices,
            total,
        ] = await Promise.all([
            this.prisma.invoice.findMany({
                where,

                skip,
                take: limit,

                include: {
                    payment: {
                        orderBy: {
                            createdAt: 'desc',
                        },
                    },

                    subscription: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true,
                                    email: true,
                                },
                            },

                            org: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                },
                            },

                            plan: {
                                include: {
                                    subscriptionProduct: true,
                                },
                            },

                            sector: {
                                select: {
                                    id: true,
                                    name: true,
                                    code: true,
                                },
                            },
                        },
                    },
                },

                orderBy: {
                    createdAt: 'desc',
                },
            }),

            this.prisma.invoice.count({
                where,
            }),
        ]);

        return {
            data: invoices,

            pagination: {
                page,
                limit,
                total,
                totalPages:
                    Math.ceil(total / limit),
            },
        };
    }


    // ============================================================
    // ADMIN - INVOICE DETAIL
    // ============================================================

    async getAdminInvoiceById(id: string) {
        const invoice =
            await this.prisma.invoice.findUnique({
                where: {
                    id,
                },

                include: {
                    payment: {
                        orderBy: {
                            createdAt: 'desc',
                        },
                    },

                    subscription: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true,
                                    email: true,
                                },
                            },

                            org: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                },
                            },

                            plan: {
                                include: {
                                    subscriptionProduct: true,
                                    planEntitlements: true,
                                },
                            },

                            sector: {
                                select: {
                                    id: true,
                                    name: true,
                                    code: true,
                                },
                            },
                        },
                    },
                },
            });

        if (!invoice) {
            throw new NotFoundException(
                'Invoice not found',
            );
        }

        return invoice;
    }


    // ============================================================
    // ADMIN - PAYMENTS
    // ============================================================

    async getAdminPayments(params?: {
        search?: string;
        status?: string;
        method?: string;
        type?: 'user' | 'org';
        page?: number;
        limit?: number;
    }) {
        const page = Math.max(
            params?.page || 1,
            1,
        );

        const limit = Math.min(
            Math.max(
                params?.limit || 20,
                1,
            ),
            100,
        );

        const skip =
            (page - 1) * limit;

        const where: any = {};

        // ----------------------------------------------------------
        // STATUS
        // ----------------------------------------------------------

        if (params?.status) {
            where.status =
                params.status;
        }

        // ----------------------------------------------------------
        // METHOD
        // ----------------------------------------------------------

        if (params?.method) {
            where.method =
                params.method;
        }

        // ----------------------------------------------------------
        // OWNER TYPE
        // ----------------------------------------------------------

        if (params?.type === 'user') {
            where.invoice = {
                subscription: {
                    userId: {
                        not: null,
                    },
                },
            };
        }

        if (params?.type === 'org') {
            where.invoice = {
                subscription: {
                    orgId: {
                        not: null,
                    },
                },
            };
        }

        // ----------------------------------------------------------
        // SEARCH
        // ----------------------------------------------------------

        if (params?.search?.trim()) {
            const search =
                params.search.trim();

            where.OR = [
                {
                    reference: {
                        contains: search,
                        mode: 'insensitive',
                    },
                },

                {
                    invoice: {
                        invoiceNumber: {
                            contains: search,
                            mode: 'insensitive',
                        },
                    },
                },

                {
                    invoice: {
                        subscription: {
                            user: {
                                email: {
                                    contains: search,
                                    mode: 'insensitive',
                                },
                            },
                        },
                    },
                },

                {
                    invoice: {
                        subscription: {
                            user: {
                                firstName: {
                                    contains: search,
                                    mode: 'insensitive',
                                },
                            },
                        },
                    },
                },

                {
                    invoice: {
                        subscription: {
                            user: {
                                lastName: {
                                    contains: search,
                                    mode: 'insensitive',
                                },
                            },
                        },
                    },
                },

                {
                    invoice: {
                        subscription: {
                            org: {
                                name: {
                                    contains: search,
                                    mode: 'insensitive',
                                },
                            },
                        },
                    },
                },

                {
                    invoice: {
                        subscription: {
                            plan: {
                                name: {
                                    contains: search,
                                    mode: 'insensitive',
                                },
                            },
                        },
                    },
                },
            ];
        }

        const [
            payments,
            total,
        ] = await Promise.all([
            this.prisma.payment.findMany({
                where,

                skip,
                take: limit,

                include: {
                    invoice: {
                        include: {
                            subscription: {
                                include: {
                                    user: {
                                        select: {
                                            id: true,
                                            firstName: true,
                                            lastName: true,
                                            email: true,
                                        },
                                    },

                                    org: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                        },
                                    },

                                    plan: {
                                        include: {
                                            subscriptionProduct:
                                                true,
                                        },
                                    },

                                    sector: {
                                        select: {
                                            id: true,
                                            name: true,
                                            code: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },

                orderBy: {
                    createdAt: 'desc',
                },
            }),

            this.prisma.payment.count({
                where,
            }),
        ]);

        return {
            data: payments,

            pagination: {
                page,
                limit,
                total,
                totalPages:
                    Math.ceil(total / limit),
            },
        };
    }


    // ============================================================
    // ADMIN - PAYMENT DETAIL
    // ============================================================

    async getAdminPaymentById(id: string) {
        const payment =
            await this.prisma.payment.findUnique({
                where: {
                    id,
                },

                include: {
                    invoice: {
                        include: {
                            subscription: {
                                include: {
                                    user: {
                                        select: {
                                            id: true,
                                            firstName: true,
                                            lastName: true,
                                            email: true,
                                        },
                                    },

                                    org: {
                                        select: {
                                            id: true,
                                            name: true,
                                            slug: true,
                                        },
                                    },

                                    plan: {
                                        include: {
                                            subscriptionProduct:
                                                true,
                                        },
                                    },

                                    sector: true,
                                },
                            },
                        },
                    },
                },
            });

        if (!payment) {
            throw new NotFoundException(
                'Payment not found',
            );
        }

        return payment;
    }


    // ============================================================
    // ADMIN - EXTEND SUBSCRIPTION
    // ============================================================

    async adminExtendSubscription(
subscriptionId: string, days: number, options?: {
    reason?: string;
}, p0?: { adminUserId: string; ipAddress: any; userAgent: any; },
    ) {
        if (
            !Number.isInteger(days) ||
            days < 1 ||
            days > 3650
        ) {
            throw new BadRequestException(
                'Extension days must be an integer between 1 and 3650',
            );
        }

        const subscription =
            await this.prisma.subscription.findUnique({
                where: {
                    id: subscriptionId,
                },

                include: {
                    plan: true,
                    sector: true,
                },
            });

        if (!subscription) {
            throw new NotFoundException(
                'Subscription not found',
            );
        }

        if (
            subscription.status ===
            'CANCELED'
        ) {
            throw new BadRequestException(
                'Canceled subscriptions cannot be extended directly. Reactivate the subscription first.',
            );
        }

        const now =
            new Date();

        /*
         * If subscription is still active,
         * extend from its current expiry.
         *
         * If already expired,
         * extend from today.
         */
        const baseDate =
            subscription.endDate >
                now
                ? new Date(
                    subscription.endDate,
                )
                : new Date(now);

        const newEndDate =
            new Date(baseDate);

        newEndDate.setDate(
            newEndDate.getDate() +
            days,
        );

        const shouldReactivate =
            subscription.status ===
            'EXPIRED' ||
            subscription.status ===
            'PAST_DUE';

        const updated =
            await this.prisma.subscription.update({
                where: {
                    id: subscriptionId,
                },

                data: {
                    endDate:
                        newEndDate,

                    ...(shouldReactivate
                        ? {
                            status:
                                'ACTIVE',
                        }
                        : {}),
                },

                include: {
                    plan: {
                        include: {
                            subscriptionProduct:
                                true,
                        },
                    },

                    sector: true,

                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },

                    org: true,
                },
            });

        if (
            updated.sectorId
        ) {
            await this.updateSectorSubscriberCount(
                updated.sectorId,
            );
        }

        console.log(
            '📅 Admin extended subscription:',
            {
                subscriptionId,

                days,

                oldEndDate:
                    subscription.endDate,

                newEndDate,

                reason:
                    options?.reason ||
                    null,
            },
        );

        return updated;
    }


    // ============================================================
    // ADMIN BILLING - RECONCILE SUBSCRIPTION
    // ============================================================

    async adminReconcileSubscription(
        subscriptionId: string,

        options: {
            reason?: string;
        },

        context: BillingAdminActionContext,
    ) {
        const subscription =
            await this.prisma.subscription.findUnique({
                where: {
                    id: subscriptionId,
                },

                include: {
                    plan: true,

                    sector: true,

                    invoices: {
                        include: {
                            payment: true,
                        },

                        orderBy: {
                            createdAt:
                                'desc',
                        },
                    },
                },
            });

        if (!subscription) {
            throw new NotFoundException(
                'Subscription not found',
            );
        }

        if (
            subscription.status ===
            'ACTIVE' &&
            subscription.endDate >
            new Date()
        ) {
            throw new BadRequestException(
                'Subscription is already active',
            );
        }

        const paidInvoice =
            subscription.invoices.find(
                (invoice) =>
                    invoice.status ===
                    'PAID',
            );

        const completedPayment =
            subscription.invoices
                .flatMap(
                    (invoice) =>
                        invoice.payment,
                )
                .find(
                    (payment) =>
                        payment.status ===
                        'COMPLETED',
                );

        if (
            !paidInvoice &&
            !completedPayment
        ) {
            throw new BadRequestException(
                'Cannot reconcile this subscription because no paid invoice or completed payment exists',
            );
        }

        const previousStatus =
            subscription.status;

        const previousStartDate =
            subscription.startDate;

        const previousEndDate =
            subscription.endDate;

        const activationDate =
            completedPayment?.paidAt ||
            paidInvoice?.paidAt ||
            new Date();

        const endDate =
            this.calculateEndDate(
                subscription.plan.billingCycle,
                false,
                activationDate,
            );

        const updated =
            await this.prisma.subscription.update({
                where: {
                    id: subscriptionId,
                },

                data: {
                    status:
                        'ACTIVE',

                    startDate:
                        activationDate,

                    endDate,

                    canceledAt:
                        null,
                },

                include: {
                    plan: {
                        include: {
                            subscriptionProduct:
                                true,
                        },
                    },

                    sector: true,

                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },

                    org: true,

                    invoices: {
                        include: {
                            payment: true,
                        },
                    },
                },
            });

        if (updated.sectorId) {
            await this.updateSectorSubscriberCount(
                updated.sectorId,
            );
        }

        await this.auditLogsService.log({
            userId:
                context.adminUserId,

            action:
                'BILLING_SUBSCRIPTION_RECONCILED',

            entityType:
                'Subscription',

            entityId:
                subscriptionId,

            metadata: {
                reason:
                    options.reason || null,

                previousStatus,

                newStatus:
                    'ACTIVE',

                previousStartDate:
                    previousStartDate.toISOString(),

                newStartDate:
                    activationDate.toISOString(),

                previousEndDate:
                    previousEndDate.toISOString(),

                newEndDate:
                    endDate.toISOString(),

                planId:
                    subscription.planId,

                planName:
                    subscription.plan.name,

                invoiceId:
                    paidInvoice?.id || null,

                invoiceNumber:
                    paidInvoice?.invoiceNumber ||
                    null,

                paymentId:
                    completedPayment?.id ||
                    null,

                paymentReference:
                    completedPayment?.reference ||
                    null,

                subscriberUserId:
                    subscription.userId,

                subscriberOrgId:
                    subscription.orgId,
            },

            ipAddress:
                context.ipAddress,

            userAgent:
                context.userAgent,

            notify: false,
            mail: false,
        });

        return updated;
    }


    // ============================================================
    // ADMIN BILLING - SUBSCRIBER DETAIL
    // ============================================================

    async getAdminSubscriberDetail(
        type: 'user' | 'org',
        subscriberId: string,
    ) {
        const normalizedType =
            type.toLowerCase();

        if (
            normalizedType !== 'user' &&
            normalizedType !== 'org'
        ) {
            throw new BadRequestException(
                'Subscriber type must be user or org',
            );
        }

        const subscriptionWhere =
            normalizedType === 'user'
                ? {
                    userId: subscriberId,
                }
                : {
                    orgId: subscriberId,
                };

        // ==========================================================
        // CUSTOMER
        // ==========================================================

        let subscriber: any;

        if (normalizedType === 'user') {
            subscriber =
                await this.prisma.user.findUnique({
                    where: {
                        id: subscriberId,
                    },

                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                });
        } else {
            subscriber =
                await this.prisma.organization.findUnique({
                    where: {
                        id: subscriberId,
                    },

                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                });
        }

        if (!subscriber) {
            throw new NotFoundException(
                'Subscriber not found',
            );
        }

        // ==========================================================
        // SUBSCRIPTIONS
        // ==========================================================

        const subscriptions =
            await this.prisma.subscription.findMany({
                where:
                    subscriptionWhere,

                include: {
                    plan: {
                        include: {
                            subscriptionProduct:
                                true,

                            planEntitlements:
                                true,
                        },
                    },

                    sector: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            type: true,
                        },
                    },

                    invoices: {
                        orderBy: {
                            createdAt:
                                'desc',
                        },

                        include: {
                            payment: {
                                orderBy: {
                                    createdAt:
                                        'desc',
                                },
                            },
                        },
                    },
                },

                orderBy: {
                    createdAt:
                        'desc',
                },
            });

        // ==========================================================
        // METRICS
        // ==========================================================

        const now =
            new Date();

        let totalPaid = 0;
        let invoiceCount = 0;
        let paymentAttempts = 0;
        let completedPayments = 0;

        for (
            const subscription
            of subscriptions
        ) {
            invoiceCount +=
                subscription.invoices.length;

            for (
                const invoice
                of subscription.invoices
            ) {
                if (
                    invoice.status ===
                    'PAID'
                ) {
                    totalPaid +=
                        Number(
                            invoice.amount ||
                            0,
                        );
                }

                paymentAttempts +=
                    invoice.payment.length;

                completedPayments +=
                    invoice.payment.filter(
                        (payment) =>
                            payment.status ===
                            'COMPLETED',
                    ).length;
            }
        }

        const activeSubscriptions =
            subscriptions.filter(
                (subscription) =>
                    subscription.status ===
                    'ACTIVE' &&
                    subscription.endDate >
                    now,
            ).length;

        const pendingSubscriptions =
            subscriptions.filter(
                (subscription) =>
                    subscription.status ===
                    'PENDING',
            ).length;

        const expiredSubscriptions =
            subscriptions.filter(
                (subscription) =>
                    subscription.status ===
                    'EXPIRED' ||
                    subscription.endDate <=
                    now,
            ).length;

        const canceledSubscriptions =
            subscriptions.filter(
                (subscription) =>
                    subscription.status ===
                    'CANCELED',
            ).length;

        // ==========================================================
        // ALL INVOICES
        // ==========================================================

        const invoices =
            subscriptions.flatMap(
                (subscription) =>
                    subscription.invoices.map(
                        (invoice) => ({
                            ...invoice,

                            subscription: {
                                id:
                                    subscription.id,

                                status:
                                    subscription.status,

                                plan:
                                    subscription.plan,

                                sector:
                                    subscription.sector,
                            },
                        }),
                    ),
            );

        invoices.sort(
            (a, b) =>
                new Date(
                    b.createdAt,
                ).getTime() -
                new Date(
                    a.createdAt,
                ).getTime(),
        );

        // ==========================================================
        // ALL PAYMENTS
        // ==========================================================

        const payments =
            invoices.flatMap(
                (invoice) =>
                    invoice.payment.map(
                        (payment) => ({
                            ...payment,

                            invoice: {
                                id:
                                    invoice.id,

                                invoiceNumber:
                                    invoice.invoiceNumber,

                                amount:
                                    invoice.amount,

                                status:
                                    invoice.status,
                            },

                            subscription:
                                invoice.subscription,
                        }),
                    ),
            );

        payments.sort(
            (a, b) =>
                new Date(
                    b.createdAt,
                ).getTime() -
                new Date(
                    a.createdAt,
                ).getTime(),
        );

        // ==========================================================
        // BILLING AUDIT ACTIVITY
        // ==========================================================

        const subscriptionIds =
            subscriptions.map(
                (subscription) =>
                    subscription.id,
            );

        const activity =
            subscriptionIds.length > 0
                ? await this.prisma.auditLog.findMany({
                    where: {
                        entityType:
                            'Subscription',

                        entityId: {
                            in:
                                subscriptionIds,
                        },
                    },

                    include: {
                        user: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true,
                            },
                        },
                    },

                    orderBy: {
                        createdAt:
                            'desc',
                    },

                    take: 100,
                })
                : [];

        return {
            type:
                normalizedType ===
                    'user'
                    ? 'USER'
                    : 'ORGANIZATION',

            subscriber,

            summary: {
                subscriptions:
                    subscriptions.length,

                activeSubscriptions,

                pendingSubscriptions,

                expiredSubscriptions,

                canceledSubscriptions,

                totalPaid,

                invoiceCount,

                paymentAttempts,

                completedPayments,
            },

            subscriptions,

            invoices,

            payments,

            activity,
        };
    }

    // ============================================================
    // ADMIN BILLING - SUBSCRIPTION DETAIL
    // ============================================================

    async getAdminSubscriptionDetail(
        subscriptionId: string,
    ) {
        const subscription =
            await this.prisma.subscription.findUnique({
                where: {
                    id: subscriptionId,
                },

                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                            phone: true,
                            createdAt: true,
                        },
                    },

                    org: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            createdAt: true,
                        },
                    },

                    plan: {
                        include: {
                            subscriptionProduct: true,
                            planEntitlements: true,
                        },
                    },

                    sector: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            type: true,
                            isPremium: true,
                            isRestricted: true,
                        },
                    },

                    invoices: {
                        orderBy: {
                            createdAt: 'desc',
                        },

                        include: {
                            payment: {
                                orderBy: {
                                    createdAt: 'desc',
                                },
                            },
                        },
                    },
                },
            });

        if (!subscription) {
            throw new NotFoundException(
                'Subscription not found',
            );
        }

        // ==========================================================
        // AUDIT ACTIVITY
        // ==========================================================

        const activity =
            await this.prisma.auditLog.findMany({
                where: {
                    entityType: 'Subscription',
                    entityId: subscriptionId,
                },

                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },

                    org: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        },
                    },
                },

                orderBy: {
                    createdAt: 'desc',
                },

                take: 100,
            });

        // ==========================================================
        // FINANCIAL SUMMARY
        // ==========================================================

        const totalPaid =
            subscription.invoices.reduce(
                (total, invoice) => {
                    if (invoice.status !== 'PAID') {
                        return total;
                    }

                    return (
                        total +
                        Number(invoice.amount || 0)
                    );
                },
                0,
            );

        const completedPayments =
            subscription.invoices.flatMap(
                (invoice) =>
                    invoice.payment.filter(
                        (payment) =>
                            payment.status ===
                            'COMPLETED',
                    ),
            );

        const paymentAttempts =
            subscription.invoices.reduce(
                (total, invoice) =>
                    total +
                    invoice.payment.length,
                0,
            );

        const now =
            new Date();

        const remainingMilliseconds =
            subscription.endDate.getTime() -
            now.getTime();

        const daysRemaining =
            Math.max(
                Math.ceil(
                    remainingMilliseconds /
                    (1000 * 60 * 60 * 24),
                ),
                0,
            );

        return {
            subscription,

            summary: {
                totalPaid,

                invoiceCount:
                    subscription.invoices.length,

                paymentAttempts,

                completedPayments:
                    completedPayments.length,

                daysRemaining,

                isCurrentlyActive:
                    subscription.status ===
                    'ACTIVE' &&
                    subscription.endDate > now,
            },

            activity,
        };
    }

    // ============================================================
    // ADMIN BILLING - CANCEL SUBSCRIPTION
    // ============================================================

    async adminCancelSubscription(
        subscriptionId: string,

        options: {
            reason?: string;
        },

        context: BillingAdminActionContext,
    ) {
        const subscription =
            await this.prisma.subscription.findUnique({
                where: {
                    id: subscriptionId,
                },

                include: {
                    plan: true,
                    sector: true,
                    user: true,
                    org: true,
                },
            });

        if (!subscription) {
            throw new NotFoundException(
                'Subscription not found',
            );
        }

        if (
            subscription.status ===
            'CANCELED'
        ) {
            throw new BadRequestException(
                'Subscription is already canceled',
            );
        }

        if (
            subscription.status ===
            'EXPIRED'
        ) {
            throw new BadRequestException(
                'Expired subscriptions cannot be canceled',
            );
        }

        const previousStatus =
            subscription.status;

        const previousEndDate =
            subscription.endDate;

        const canceledAt =
            new Date();

        const updated =
            await this.prisma.subscription.update({
                where: {
                    id: subscriptionId,
                },

                data: {
                    status: 'CANCELED',

                    canceledAt,

                    endDate: canceledAt,
                },

                include: {
                    plan: {
                        include: {
                            subscriptionProduct:
                                true,
                        },
                    },

                    sector: true,

                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },

                    org: true,

                    invoices: true,
                },
            });

        if (updated.sectorId) {
            await this.updateSectorSubscriberCount(
                updated.sectorId,
            );
        }

        await this.auditLogsService.log({
            userId:
                context.adminUserId,

            action:
                'BILLING_SUBSCRIPTION_CANCELED',

            entityType:
                'Subscription',

            entityId:
                subscriptionId,

            metadata: {
                reason:
                    options.reason || null,

                planId:
                    subscription.planId,

                planName:
                    subscription.plan.name,

                sectorId:
                    subscription.sectorId,

                previousStatus,

                newStatus:
                    'CANCELED',

                previousEndDate:
                    previousEndDate.toISOString(),

                newEndDate:
                    canceledAt.toISOString(),

                subscriberUserId:
                    subscription.userId,

                subscriberOrgId:
                    subscription.orgId,
            },

            ipAddress:
                context.ipAddress,

            userAgent:
                context.userAgent,

            notify: false,
            mail: false,
        });

        return updated;
    }

}