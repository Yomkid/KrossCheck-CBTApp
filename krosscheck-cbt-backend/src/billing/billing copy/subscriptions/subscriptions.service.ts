// src/billing/subscriptions/subscriptions.service.ts

import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service'; // adjust path if different

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new subscription and its initial invoice
   * @param orgId Organization ID
   * @param planId Selected Plan ID
   */
  async createSubscription(orgId: string, planId: string) {
    // 1️⃣ Find the selected plan
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) {
      throw new BadRequestException('Invalid plan');
    }

    // 2️⃣ Create subscription entry
    const subscription = await this.prisma.subscription.create({
      data: {
        orgId,
        planId,
        startDate: new Date(),
        endDate: new Date(), // You can adjust later when payment confirms
        status: 'PENDING',   // Mark pending until Paystack payment success
      },
    });

    // 3️⃣ Create an invoice for this subscription
    const invoice = await this.prisma.invoice.create({
      data: {
        subscriptionId: subscription.id,
        amount: plan.price,
        dueDate: new Date(),
        status: 'PENDING',
      },
    });

    // 4️⃣ Return both
    return { subscription, invoice };
  }
}
