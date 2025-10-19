// src/billing/billing.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionStatus } from '@prisma/client';

@Injectable()
export class BillingService {
    constructor(private prisma: PrismaService) { }

    // src/billing/billing.service.ts
    async getBillingOverview(userId: string, orgId?: string) {
        console.log('=== BILLING OVERVIEW DEBUG ===');
        console.log('User ID:', userId);
        console.log('Org ID:', orgId);

        // Get ALL subscriptions for this user/org to see what exists
        const allSubscriptions = await this.prisma.subscription.findMany({
            where: {
                OR: [
                    { userId },
                    { orgId },
                ],
            },
            select: {
                id: true,
                status: true,
                userId: true,
                orgId: true,
                plan: {
                    select: {
                        name: true,
                        price: true,
                    }
                }
            }
        });

        console.log('All subscriptions found:', allSubscriptions);
        console.log('Subscription count:', allSubscriptions.length);

        // FIX: Count active subscriptions from the data we already fetched
        const activeSubscriptions = allSubscriptions.filter(
            sub => sub.status === 'ACTIVE'
        ).length;

        console.log('Active subscriptions count (corrected):', activeSubscriptions);

        // Get user's invoices
        const invoices = await this.prisma.invoice.findMany({
            where: {
                subscription: {
                    OR: [
                        { userId },
                        { orgId },
                    ],
                },
            },
            include: {
                subscription: {
                    include: {
                        plan: true,
                    },
                },
                payment: true,
            },
        });

        // Calculate stats
        const totalSpent = invoices
            .filter(invoice => invoice.status === 'PAID')
            .reduce((sum, invoice) => sum + Number(invoice.amount), 0);

        const pendingInvoices = invoices.filter(invoice => invoice.status === 'PENDING').length;

        // Find upcoming payment (oldest pending invoice)
        const upcomingInvoice = invoices
            .filter(invoice => invoice.status === 'PENDING')
            .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];

        // Determine overall subscription status
        let subscriptionStatus = 'CANCELED';
        if (activeSubscriptions > 0) {
            subscriptionStatus = 'ACTIVE';
        } else if (allSubscriptions.some(sub => sub.status === 'TRIALING')) {
            subscriptionStatus = 'TRIALING';
        } else if (allSubscriptions.some(sub => sub.status === 'PENDING')) {
            subscriptionStatus = 'PENDING';
        }

        console.log('Final subscriptionStatus:', subscriptionStatus);
        console.log('=== END DEBUG ===');

        return {
            totalSpent,
            activeSubscriptions, // This should now be 4
            pendingInvoices,
            upcomingPayment: upcomingInvoice ? Number(upcomingInvoice.amount) : undefined,
            nextBillingDate: upcomingInvoice?.dueDate,
            subscriptionStatus,
        };
    }

    async getBillingStats(orgId?: string) {
        // Organization-wide stats (for org admins)
        if (orgId) {
            const orgInvoices = await this.prisma.invoice.findMany({
                where: {
                    subscription: {
                        orgId,
                    },
                },
                include: {
                    subscription: {
                        include: {
                            plan: true,
                        },
                    },
                    payment: true,
                },
            });

            const totalRevenue = orgInvoices
                .filter(invoice => invoice.status === 'PAID')
                .reduce((sum, invoice) => sum + Number(invoice.amount), 0);

            const monthlyRecurringRevenue = await this.calculateMRR(orgId);

            // FIX: Use SubscriptionStatus enum
            const activeSubscriptions = await this.prisma.subscription.count({
                where: {
                    orgId,
                    status: SubscriptionStatus.ACTIVE,
                },
            });

            const pendingInvoices = orgInvoices.filter(invoice => invoice.status === 'PENDING').length;

            return {
                totalRevenue,
                monthlyRecurringRevenue,
                activeSubscriptions,
                pendingInvoices,
            };
        }

        // System-wide stats (for system admins)
        const allInvoices = await this.prisma.invoice.findMany({
            include: {
                subscription: {
                    include: {
                        plan: true,
                    },
                },
                payment: true,
            },
        });

        const totalRevenue = allInvoices
            .filter(invoice => invoice.status === 'PAID')
            .reduce((sum, invoice) => sum + Number(invoice.amount), 0);

        // FIX: Use SubscriptionStatus enum
        const activeSubscriptions = await this.prisma.subscription.count({
            where: {
                status: SubscriptionStatus.ACTIVE,
            },
        });

        const pendingInvoices = allInvoices.filter(invoice => invoice.status === 'PENDING').length;

        return {
            totalRevenue,
            activeSubscriptions,
            pendingInvoices,
            monthlyRecurringRevenue: await this.calculateSystemMRR(),
        };
    }

    private async calculateMRR(orgId: string): Promise<number> {
        // FIX: Use SubscriptionStatus enum
        const activeSubscriptions = await this.prisma.subscription.findMany({
            where: {
                orgId,
                status: SubscriptionStatus.ACTIVE,
            },
            include: {
                plan: true,
            },
        });

        return activeSubscriptions.reduce((mrr, subscription) => {
            const monthlyPrice = subscription.plan.billingCycle === 'MONTHLY'
                ? Number(subscription.plan.price)
                : Number(subscription.plan.price) / 12;
            return mrr + monthlyPrice;
        }, 0);
    }

    private async calculateSystemMRR(): Promise<number> {
        // FIX: Use SubscriptionStatus enum
        const activeSubscriptions = await this.prisma.subscription.findMany({
            where: {
                status: SubscriptionStatus.ACTIVE,
            },
            include: {
                plan: true,
            },
        });

        return activeSubscriptions.reduce((mrr, subscription) => {
            const monthlyPrice = subscription.plan.billingCycle === 'MONTHLY'
                ? Number(subscription.plan.price)
                : Number(subscription.plan.price) / 12;
            return mrr + monthlyPrice;
        }, 0);
    }
}