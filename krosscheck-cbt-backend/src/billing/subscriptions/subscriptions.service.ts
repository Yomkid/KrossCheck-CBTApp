import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PaystackService } from '../payments/paystack.service'; // We'll add this next

@Injectable()
export class SubscriptionsService {
  constructor(
    private prisma: PrismaService,
    private paystackService: PaystackService,
  ) {}

  async createSubscription(orgId: string, planId: string, sectorId?: string) {
    // 1️⃣ Validate Plan
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new BadRequestException('Invalid plan');

    // 2️⃣ Optional Sector Validation
    let sectorExams: Array<{ 
      id: string; 
      createdAt: Date; 
      sectorId: string; 
      examId: string; 
      exam: { id: string; title: string }; 
    }> = [];
    if (sectorId) {
      const sector = await this.prisma.sector.findUnique({ where: { id: sectorId } });
      if (!sector) throw new BadRequestException('Invalid sector');

      sectorExams = await this.prisma.sectorExam.findMany({
        where: { sectorId },
        include: { exam: { select: { id: true, title: true } } },
      });
    }

    // 3️⃣ Create Subscription
    const subscription = await this.prisma.subscription.create({
      data: {
        orgId,
        planId,
        sectorId,
        startDate: new Date(),
        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)), // 1 month cycle
        status: 'PENDING',
      },
    });

    // 4️⃣ Create Invoice
    const invoice = await this.prisma.invoice.create({
      data: {
        subscriptionId: subscription.id,
        amount: plan.price,
        currency: 'NGN',
        dueDate: new Date(),
        status: 'PENDING',
      },
    });

    // 5️⃣ Initialize Paystack Payment
    const paystackInit = await this.paystackService.initializePayment({
      email: `${orgId}@krosscheck.com`, // Replace with organization or admin email
      amount: Number(plan.price) * 100, // Convert to kobo
      metadata: {
        orgId,
        planId,
        sectorId,
        subscriptionId: subscription.id,
        invoiceId: invoice.id,
      },
    });

    return {
      message: 'Subscription created. Proceed to payment.',
      subscription,
      invoice,
      sectorExams,
      payment: paystackInit,
    };
  }
}
