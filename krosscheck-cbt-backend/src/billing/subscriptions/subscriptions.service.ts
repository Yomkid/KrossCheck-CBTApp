import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaystackService } from '../payments/paystack.service';

@Injectable()
export class SubscriptionsService {
    constructor(
        private prisma: PrismaService,
        private paystackService: PaystackService,
    ) { }

    // 🔹 Create a subscription (org or user)
    async createSubscription(options: {
        orgId?: string;
        userId?: string;
        planId: string;
        sectorId?: string;
    }) {
        const { orgId, userId, planId, sectorId } = options;

        if (!orgId && !userId)
            throw new BadRequestException('Either orgId or userId is required');

        // ✅ Validate org or user exists
        if (orgId) {
            const org = await this.prisma.organization.findUnique({
                where: { id: orgId },
            });
            if (!org) throw new BadRequestException('Organization not found');
        }
        if (userId) {
            const user = await this.prisma.user.findUnique({ where: { id: userId } });
            if (!user) throw new BadRequestException('User not found');
        }

        // ✅ Validate plan
        const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
        if (!plan) throw new BadRequestException('Plan not found');

        // ✅ Optional sector validation
        if (sectorId) {
            const sector = await this.prisma.sector.findUnique({ where: { id: sectorId } });
            if (!sector) throw new BadRequestException('Sector not found');
        }

        // 🔹 Create Subscription
        const subscription = await this.prisma.subscription.create({
            data: {
                orgId,
                userId,
                planId,
                sectorId,
                startDate: new Date(),
                endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)), // 1 month
                status: 'PENDING',
            },
        });

        const exists = await this.prisma.subscription.findFirst({
            where: { OR: [{ userId }, { orgId }], planId, sectorId, status: 'ACTIVE' }
        });
        if (exists) throw new BadRequestException('Already subscribed');


        // 🔹 Create Invoice
        const invoice = await this.prisma.invoice.create({
            data: {
                subscriptionId: subscription.id,
                amount: plan.price,
                currency: 'NGN',
                dueDate: new Date(),
                status: 'PENDING',
            },
        });

        // 🔹 Initialize Paystack Payment
        const paystackInit = await this.paystackService.initializePayment({
            email: orgId ? `${orgId}@krosscheckapp.com` : `${userId}@krosscheckapp.com`,
            amount: Number(plan.price) * 100,
            metadata: { subscriptionId: subscription.id, invoiceId: invoice.id, orgId, userId, planId, sectorId },
        });

        return {
            message: 'Subscription created. Proceed to payment.',
            subscription,
            invoice,
            payment: paystackInit,
        };
    }

    // 🔹 List all subscriptions
    async findAll() {
        return this.prisma.subscription.findMany({
            include: { plan: true, sector: true, org: true, user: true, invoices: true },
        });
    }

    // 🔹 Get subscription by ID
    async findOne(id: string) {
        return this.prisma.subscription.findUnique({
            where: { id },
            include: { plan: true, sector: true, org: true, user: true, invoices: true },
        });
    }

    // 🔹 Check if user/org has active subscription for a sector
    async checkAccess({ userId, orgId, sectorId }: { userId?: string; orgId?: string; sectorId: string }) {
        const subscription = await this.prisma.subscription.findFirst({
            where: {
                OR: [
                    { orgId, status: 'ACTIVE', endDate: { gt: new Date() } },
                    { userId, status: 'ACTIVE', endDate: { gt: new Date() } },
                ],
                sectorId,
            },
        });
        return subscription ? true : false;
    }
}
