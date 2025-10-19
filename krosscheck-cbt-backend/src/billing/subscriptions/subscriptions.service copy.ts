import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Sector, Plan } from '@prisma/client';
import { PaymentsService } from '../payments/payments.service';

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

            // ✅ Check if already has active subscription for this plan+sector combo
            const existingSubscription = await this.prisma.subscription.findFirst({
                where: {
                    OR: [{ userId }, { orgId }],
                    planId,
                    sectorId: sectorId || null,
                    status: 'ACTIVE',
                    endDate: { gt: new Date() }
                }
            });

            if (existingSubscription) {
                throw new BadRequestException('Active subscription already exists for this plan and sector');
            }

            // 🔹 Handle free vs paid subscriptions differently
            const isFreePlan = Number(plan.price) === 0;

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
                status: subscription.status
            });

            // Create Invoice
            const invoice = await this.prisma.invoice.create({
                data: {
                    subscriptionId: subscription.id,
                    amount: plan.price,
                    currency: 'NGN',
                    dueDate: new Date(),
                    status: isFreePlan ? 'PAID' : 'PENDING',
                    paidAt: isFreePlan ? new Date() : null,
                },
            });

            console.log('✅ Invoice created:', {
                id: invoice.id,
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
            // This will create the payment record in the database
            console.log('💰 Initializing payment for invoice:', invoice.id);
            
            const entityId = userId || orgId;
            if (!entityId) {
                throw new BadRequestException('User ID or Organization ID is required');
            }
            
            const paymentInit = await this.paymentsService.initializePayment(
                invoice.id,
                entityId,    // Pass userId or orgId (now guaranteed to be string)
                userEmail    // Pass actual user email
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

        // Get user's active subscriptions
        const activeSubscriptions = await this.prisma.subscription.findMany({
            where: {
                OR: [
                    { orgId, status: 'ACTIVE', endDate: { gt: new Date() } },
                    { userId, status: 'ACTIVE', endDate: { gt: new Date() } },
                ],
            },
            include: { plan: true }
        });

        if (activeSubscriptions.length === 0) {
            return {
                hasAccess: false,
                reason: 'No active subscription found',
                requiresSubscription: true
            };
        }

        // Check if any subscription grants access to this sector
        for (const subscription of activeSubscriptions) {
            const planCode = subscription.plan.code;

            // Sector-specific subscription
            if (subscription.sectorId === sectorId) {
                return {
                    hasAccess: true,
                    reason: `Direct subscription to this sector with ${planCode} plan`,
                    requiresSubscription: false
                };
            }

            // General subscription (no specific sector) - check plan capabilities
            if (!subscription.sectorId) {
                // Restricted sectors require any subscription
                if (sector.isRestricted && !sector.isPremium) {
                    return {
                        hasAccess: true,
                        reason: `Access granted through ${planCode} plan`,
                        requiresSubscription: false
                    };
                }

                // Premium sectors require PREMIUM or PRO plan
                if (sector.isPremium && ['PREMIUM', 'PRO'].includes(planCode)) {
                    return {
                        hasAccess: true,
                        reason: `Premium access granted through ${planCode} plan`,
                        requiresSubscription: false
                    };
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
        return this.prisma.subscription.findMany({
            where: {
                OR: [
                    { userId, status: 'ACTIVE', endDate: { gt: new Date() } },
                    { orgId, status: 'ACTIVE', endDate: { gt: new Date() } },
                ],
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
        });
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

    // 🔹 Helper method to get access description
    private getAccessDescription(planCode: string, sector: SectorWithCounts | null): string {
        if (!sector) {
            return `General access with ${planCode} plan`;
        }

        if (sector.isPremium) {
            return `Access to premium sector "${sector.name}" with ${planCode} plan`;
        } else if (sector.isRestricted) {
            return `Access to restricted sector "${sector.name}" with ${planCode} plan`;
        } else {
            return `Access to free sector "${sector.name}" with ${planCode} plan`;
        }
    }
}