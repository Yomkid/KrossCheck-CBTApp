import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Sector, Plan } from '@prisma/client';
import { PaymentsService } from '../payments/payments.service';
import { Cron, CronExpression } from '@nestjs/schedule';

// 👇 Export these interfaces
export interface SectorWithCounts extends Sector {
    _count?: {
        sectorExams: number;
    };
}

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

@Injectable()
export class SubscriptionsService {
    constructor(
        private prisma: PrismaService,
        private paymentsService: PaymentsService,
    ) { }

    // Add this method to your SubscriptionsService class
    private async generateInvoiceNumber(): Promise<string> {
        const year = new Date().getFullYear();

        // Find the last invoice for this year
        const lastInvoice = await this.prisma.invoice.findFirst({
            where: {
                invoiceNumber: {
                    startsWith: `INV-${year}-`
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            select: {
                invoiceNumber: true
            }
        });

        let sequence = 1;
        if (lastInvoice?.invoiceNumber) {
            // Extract sequence number from last invoice (e.g., INV-2024-0015 → 15)
            const match = lastInvoice.invoiceNumber.match(/INV-(\d+)-(\d+)/);
            if (match && match[2]) {
                sequence = parseInt(match[2]) + 1;
            }
        }

        // Format: INV-YYYY-Sequence (padded to 4 digits)
        return `INV-${year}-${sequence.toString().padStart(4, '0')}`;
    }

    // 🔹 Create a subscription (org or user) with plan-based access control
    async createSubscription(options: {
        orgId?: string;
        userId?: string;
        planId: string;
        sectorId?: string;
    }): Promise<SubscriptionResponse> {
        try {
            console.log('🚀 Creating subscription with options:', options);
            const { orgId, userId, planId, sectorId } = options;

            if (!orgId && !userId)
                throw new BadRequestException('Either orgId or userId is required');

            // ✅ Get user email for payment initialization
            let userEmail: string;

            if (orgId) {
                const org = await this.prisma.organization.findUnique({
                    where: { id: orgId },
                });
                if (!org) throw new BadRequestException('Organization not found');

                // Use organization name for email or generate one
                userEmail = `${org.slug || orgId}@krosscheckapp.com`;
            } else {
                const user = await this.prisma.user.findUnique({
                    where: { id: userId }
                });
                if (!user) throw new BadRequestException('User not found');
                userEmail = user.email;
            }

            // ✅ Validate plan
            const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
            if (!plan) throw new BadRequestException('Plan not found');

            let sector: SectorWithCounts | null = null;
            // ✅ Validate sector and check access rules
            if (sectorId) {
                sector = await this.prisma.sector.findUnique({
                    where: { id: sectorId },
                    include: { _count: { select: { sectorExams: true } } }
                });
                if (!sector) throw new BadRequestException('Sector not found');

                // 🔹 Check if plan can access this sector
                if (sector.isPremium && !['PREMIUM', 'PRO'].includes(plan.code)) {
                    throw new BadRequestException('Premium sector requires PREMIUM or PRO plan');
                }
            }

            // 🔥 CRITICAL FIX: Check subscriptions separately based on type
            if (userId && sectorId) {
                // USER content subscription - check for same user + sector
                const existingUserSub = await this.prisma.subscription.findFirst({
                    where: {
                        userId: userId,           // Only this user
                        sectorId: sectorId,       // Only this sector
                        status: 'ACTIVE',
                        endDate: { gt: new Date() }
                    }
                });
                if (existingUserSub) {
                    throw new BadRequestException('You already have an active subscription for this sector');
                }
            } else if (orgId && !sectorId) {
                // ORG feature subscription - check for same org + plan
                const existingOrgSub = await this.prisma.subscription.findFirst({
                    where: {
                        orgId: orgId,             // Only this org
                        planId: planId,           // Only this plan
                        sectorId: null,           // Org subs don't have sectors
                        status: 'ACTIVE',
                        endDate: { gt: new Date() }
                    }
                });
                if (existingOrgSub) {
                    throw new BadRequestException('Organization already has an active subscription for this plan');
                }
            } else {
                // Mixed or invalid subscription type
                throw new BadRequestException('Invalid subscription combination');
            }

            // 🔹 Handle free vs paid subscriptions differently
            const isFreePlan = Number(plan.price) === 0;


            // ==========================================
            // ♻️ REUSE EXISTING PENDING SUBSCRIPTION
            // ==========================================

            const pendingSubscription =
                await this.prisma.subscription.findFirst({
                    where: {
                        ...(userId
                            ? { userId }
                            : { orgId }),

                        planId,

                        sectorId: sectorId ?? null,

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
                pendingSubscription.invoices.length > 0
            ) {
                const existingInvoice =
                    pendingSubscription.invoices[0];

                console.log('♻️ Reusing pending subscription', {
                    subscriptionId: pendingSubscription.id,
                    invoiceId: existingInvoice.id,
                    invoiceNumber: existingInvoice.invoiceNumber,
                });

                const entityId = userId || orgId;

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

            // 🔹 Create Subscription
            const subscription = await this.prisma.subscription.create({
                data: {
                    orgId,
                    userId,
                    planId,
                    sectorId,
                    startDate: new Date(),
                    endDate: isFreePlan
                        ? new Date(new Date().setFullYear(new Date().getFullYear() + 10))
                        : new Date(new Date().setMonth(new Date().getMonth() + 1)),
                    status: isFreePlan ? 'ACTIVE' : 'PENDING',
                },
            });

            console.log('✅ Subscription created:', {
                id: subscription.id,
                type: orgId ? 'ORG' : 'USER',
                userId: subscription.userId,
                orgId: subscription.orgId,
                sectorId: subscription.sectorId,
                status: subscription.status
            });

            // 🔥 FIX: Generate invoice number before creating invoice
            const invoiceNumber = await this.generateInvoiceNumber();


            // Create Invoice
            const invoice = await this.prisma.invoice.create({
                data: {
                    subscriptionId: subscription.id,
                    invoiceNumber, // Use generated professional invoice number
                    amount: plan.price,
                    currency: 'NGN',
                    dueDate: new Date(),
                    status: isFreePlan ? 'PAID' : 'PENDING',
                    paidAt: isFreePlan ? new Date() : null,
                },
            });

            console.log('✅ Invoice created:', {
                id: invoice.id,
                invoiceNumber: invoice.invoiceNumber, // Log the invoice number
                amount: invoice.amount,
                status: invoice.status,
                subscriptionId: invoice.subscriptionId
            });

            // For free plans, no payment needed
            if (isFreePlan) {
                return {
                    message: 'Subscription activated successfully',
                    subscription,
                    invoice,
                    payment: null,
                };
            }

            // For paid plans, initialize payment using PaymentsService
            console.log('💰 Initializing payment for invoice:', invoice.id);

            const entityId = userId || orgId;
            if (!entityId) {
                throw new BadRequestException('User ID or Organization ID is required');
            }

            const paymentInit = await this.paymentsService.initializePayment(
                invoice.id,
                entityId,
                userEmail
            );

            console.log('✅ Payment initialized:', {
                reference: paymentInit.reference,
                hasAuthorizationUrl: !!paymentInit.authorization_url
            });

            return {
                message: 'Subscription created. Proceed to payment.',
                subscription,
                invoice,
                payment: paymentInit,
            };

        } catch (error) {
            console.error('❌ Subscription creation failed:', error);
            throw error;
        }
    }

    // 🔹 Check if user/org can access a sector (enhanced with plan-based logic)
    async checkAccess({ userId, orgId, sectorId }: { userId?: string; orgId?: string; sectorId: string }): Promise<AccessCheckResult> {
        // Get sector details
        const sector = await this.prisma.sector.findUnique({
            where: { id: sectorId },
        });

        if (!sector) throw new NotFoundException('Sector not found');

        // Free sectors are accessible to everyone
        if (!sector.isPremium && !sector.isRestricted) {
            return {
                hasAccess: true,
                reason: 'Sector is free and accessible to everyone',
                requiresSubscription: false
            };
        }

        // 🔥 FIX: Check access in priority order

        // 1. First check USER's personal subscriptions
        if (userId) {
            const userSubscriptions = await this.prisma.subscription.findMany({
                where: {
                    userId: userId, // Only this user's subscriptions
                    status: 'ACTIVE',
                    endDate: { gt: new Date() }
                },
                include: { plan: { include: { subscriptionProduct: true } } }
            });

            // Check if user has direct subscription to this sector
            const userSectorSub = userSubscriptions.find(sub => sub.sectorId === sectorId);
            if (userSectorSub) {
                return {
                    hasAccess: true,
                    reason: `You are subscribed to this sector with ${userSectorSub.plan.code} plan`,
                    requiresSubscription: false
                };
            }

            // Check if user has general subscription that grants access
            const userGeneralSub = userSubscriptions.find(sub => !sub.sectorId && sub.plan.subscriptionProduct?.key === 'CBT_SECTOR_ACCESS');
            if (userGeneralSub) {
                const planCode = userGeneralSub.plan.code;
                if (sector.isRestricted && !sector.isPremium) {
                    return {
                        hasAccess: true,
                        reason: `Access granted through your ${planCode} plan`,
                        requiresSubscription: false
                    };
                }
                if (sector.isPremium && ['PREMIUM', 'PRO'].includes(planCode)) {
                    return {
                        hasAccess: true,
                        reason: `Premium access granted through your ${planCode} plan`,
                        requiresSubscription: false
                    };
                }
            }
        }

        // 2. Then check ORGANIZATION subscriptions (if user belongs to org)
        if (orgId && userId) {
            // Verify user belongs to this organization
            const orgMembership = await this.prisma.membership.findFirst({
                where: {
                    userId: userId,
                    orgId: orgId,
                    status: 'ACTIVE'
                }
            });

            if (orgMembership) {
                const orgSubscriptions = await this.prisma.subscription.findMany({
                    where: {
                        orgId: orgId, // Only this org's subscriptions
                        status: 'ACTIVE',
                        endDate: { gt: new Date() }
                    },
                    include: { plan: { include: { subscriptionProduct: true } } }
                });

                // Check if org has subscription that grants access to this sector
                for (const orgSub of orgSubscriptions) {
                    const planCode = orgSub.plan.code;

                    // Org sector-specific subscription
                    if (orgSub.sectorId === sectorId) {
                        return {
                            hasAccess: true,
                            reason: `Your organization is subscribed to this sector with ${planCode} plan`,
                            requiresSubscription: false
                        };
                    }

                    // Org general subscription
                    if (!orgSub.sectorId) {
                        if (sector.isRestricted && !sector.isPremium) {
                            return {
                                hasAccess: true,
                                reason: `Access granted through your organization's ${planCode} plan`,
                                requiresSubscription: false
                            };
                        }
                        if (sector.isPremium && ['PREMIUM', 'PRO'].includes(planCode)) {
                            return {
                                hasAccess: true,
                                reason: `Premium access granted through your organization's ${planCode} plan`,
                                requiresSubscription: false
                            };
                        }
                    }
                }
            }
        }

        return {
            hasAccess: false,
            reason: sector.isPremium
                ? 'Premium sector requires PREMIUM or PRO plan'
                : 'Sector requires an active subscription',
            requiresSubscription: true
        };
    }

    // 🔹 Get user's active subscriptions
    async getUserSubscriptions(userId?: string, orgId?: string) {
        // 🔥 FIX: Return separate lists for user and org subscriptions
        const [userSubscriptions, orgSubscriptions] = await Promise.all([
            // User's personal subscriptions
            userId ? this.prisma.subscription.findMany({
                where: {
                    userId: userId,
                    status: 'ACTIVE',
                    endDate: { gt: new Date() }
                },
                include: {
                    plan: true,
                    sector: true,
                    invoices: {
                        where: { status: 'PAID' },
                        orderBy: { paidAt: 'desc' },
                        take: 1
                    }
                },
                orderBy: { createdAt: 'desc' }
            }) : [],

            // Organization subscriptions (if user belongs to org)
            orgId && userId ? this.prisma.subscription.findMany({
                where: {
                    orgId: orgId,
                    status: 'ACTIVE',
                    endDate: { gt: new Date() }
                },
                include: {
                    plan: true,
                    sector: true,
                    org: true,
                    invoices: {
                        where: { status: 'PAID' },
                        orderBy: { paidAt: 'desc' },
                        take: 1
                    }
                },
                orderBy: { createdAt: 'desc' }
            }) : []
        ]);

        return {
            userSubscriptions,
            orgSubscriptions,
            allSubscriptions: [...userSubscriptions, ...orgSubscriptions]
        };
    }

    // 🔹 Get recommended plan for a sector
    async getRecommendedPlan(sectorId: string) {
        const sector = await this.prisma.sector.findUnique({
            where: { id: sectorId },
        });

        if (!sector) throw new NotFoundException('Sector not found');

        if (sector.isPremium) {
            return await this.prisma.plan.findFirst({
                where: { code: 'PREMIUM', isActive: true }
            });
        } else if (sector.isRestricted) {
            return await this.prisma.plan.findFirst({
                where: { code: 'FREE', isActive: true }
            });
        } else {
            return await this.prisma.plan.findFirst({
                where: { code: 'FREE', isActive: true }
            });
        }
    }

    // 🔹 List all subscriptions
    async findAll() {
        return this.prisma.subscription.findMany({
            include: { plan: true, sector: true, org: true, user: true, invoices: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    // 🔹 Get subscription by ID
    async findOne(id: string) {
        const subscription = await this.prisma.subscription.findUnique({
            where: { id },
            include: { plan: true, sector: true, org: true, user: true, invoices: true },
        });

        if (!subscription) throw new NotFoundException('Subscription not found');
        return subscription;
    }

    // 🔹 Helper method to update sector subscriber count
    private async updateSectorSubscriberCount(sectorId: string): Promise<void> {
        const subscriberCount = await this.prisma.subscription.count({
            where: {
                sectorId,
                status: 'ACTIVE',
                endDate: { gt: new Date() }
            }
        });

        await this.prisma.sector.update({
            where: { id: sectorId },
            data: { subscriberCount }
        });
    }

    // added to SubscriptionsService — new method, existing createSubscription untouched

    async subscribeToProductPlan(params: {
        userId?: string;
        orgId?: string;
        planId: string;
        resourceType?: string;
        resourceId?: string;
    }): Promise<SubscriptionResponse> {
        const { userId, orgId, planId, resourceType, resourceId } = params;

        if (!userId && !orgId) {
            throw new BadRequestException('Either userId or orgId is required');
        }

        const plan = await this.prisma.plan.findUnique({
            where: { id: planId },
            include: { subscriptionProduct: true },
        });
        if (!plan) throw new BadRequestException('Plan not found');
        if (!plan.subscriptionProduct) throw new BadRequestException('Plan is not attached to a product');

        const existing = await this.prisma.subscription.findFirst({
            where: {
                ...(userId ? { userId } : { orgId }),
                plan: { subscriptionProductId: plan.subscriptionProductId },
                resourceType: resourceType ?? null,
                resourceId: resourceId ?? null,
                status: 'ACTIVE',
                endDate: { gt: new Date() },
            },
        });
        if (existing) {
            throw new BadRequestException(`Already has an active subscription for ${plan.subscriptionProduct.key}`);
        }

        const isFreePlan = Number(plan.price) === 0;

        // ==========================================
        // ♻️ REUSE EXISTING PENDING SUBSCRIPTION
        // ==========================================

        const pendingSubscription =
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
            pendingSubscription.invoices.length > 0
        ) {
            const invoice =
                pendingSubscription.invoices[0];

            const entityId =
                userId || orgId!;

            let userEmail: string;

            if (userId) {
                const user =
                    await this.prisma.user.findUnique({
                        where: {
                            id: userId,
                        },
                    });

                if (!user) {
                    throw new BadRequestException(
                        'User not found',
                    );
                }

                userEmail =
                    user.email;
            } else {
                const org =
                    await this.prisma.organization.findUnique({
                        where: {
                            id: orgId!,
                        },
                    });

                if (!org) {
                    throw new BadRequestException(
                        'Organization not found',
                    );
                }

                userEmail =
                    `${org.slug}@krosscheckapp.com`;
            }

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

        const subscription = await this.prisma.subscription.create({
            data: {
                userId,
                orgId,
                planId,
                resourceType: resourceType ?? null,
                resourceId: resourceId ?? null,
                startDate: new Date(),
                endDate: isFreePlan
                    ? new Date(new Date().setFullYear(new Date().getFullYear() + 10))
                    : new Date(new Date().setMonth(new Date().getMonth() + 1)),
                status: isFreePlan ? 'ACTIVE' : 'PENDING',
            },
        });

        const invoiceNumber = await this.generateInvoiceNumber(); // reuse existing private method
        const invoice = await this.prisma.invoice.create({
            data: {
                subscriptionId: subscription.id,
                invoiceNumber,
                amount: plan.price,
                currency: 'NGN',
                dueDate: new Date(),
                status: isFreePlan ? 'PAID' : 'PENDING',
                paidAt: isFreePlan ? new Date() : null,
            },
        });

        if (isFreePlan) {
            return { message: 'Subscription activated successfully', subscription, invoice, payment: null };
        }

        const entityId = userId || orgId!;
        let userEmail: string;
        if (userId) {
            const user = await this.prisma.user.findUnique({ where: { id: userId } });
            userEmail = user!.email;
        } else {
            const org = await this.prisma.organization.findUnique({ where: { id: orgId! } });
            userEmail = `${org?.slug}@krosscheckapp.com`;
        }

        const paymentInit = await this.paymentsService.initializePayment(invoice.id, entityId, userEmail);

        return { message: 'Subscription created. Proceed to payment.', subscription, invoice, payment: paymentInit };
    }

    // add @Cron method to the class:
    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async expireLapsedSubscriptions() {
        const result = await this.prisma.subscription.updateMany({
            where: { status: 'ACTIVE', endDate: { lte: new Date() } },
            data: { status: 'EXPIRED' },
        });
        if (result.count > 0) {
            console.log(`Expired ${result.count} lapsed subscriptions.`);
        }
    }
}