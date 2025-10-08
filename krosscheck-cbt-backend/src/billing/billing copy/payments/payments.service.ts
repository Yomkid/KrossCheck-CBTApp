// src/billing/payments/payments.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { PaystackService } from './paystack.service';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private paystack: PaystackService,
  ) {}

  // Initialize a payment for an invoice
  async initializePayment(invoiceId: string, userEmail: string, callbackUrl: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { subscription: { include: { plan: true } } },
    });
    if (!invoice) throw new BadRequestException('Invoice not found');

    const reference = `INV-${invoice.id}-${Date.now()}`;

    // create a pending payment
    const payment = await this.prisma.payment.create({
      data: {
        invoiceId: invoice.id,
        amount: invoice.amount,
        method: 'PAYSTACK',
        status: 'PENDING',
        transactionId: reference,
      },
    });

    // call Paystack API
    const paystackResp = await this.paystack.initializePayment(
      userEmail,
      Number(invoice.amount) * 100, // kobo
      reference,
      callbackUrl,
    );

    return {
      authorization_url: paystackResp.authorization_url,
      access_code: paystackResp.access_code,
      reference,
    };
  }

  // Webhook event
  async handleWebhook(data: any) {
    const reference = data.reference;
    const payment = await this.prisma.payment.findFirst({
      where: { transactionId: reference },
      include: { invoice: { include: { subscription: true } } },
    });
    if (!payment) return;

    if (data.status === 'success' && payment.status === 'PENDING') {
      // Update payment & invoice
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'COMPLETED' },
      });

      await this.prisma.invoice.update({
        where: { id: payment.invoiceId },
        data: { status: 'PAID', paidAt: new Date() },
      });

      // Activate subscription
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1); // example: 1-month plan

      await this.prisma.subscription.update({
        where: { id: payment.invoice.subscriptionId },
        data: {
          status: 'ACTIVE',
          startDate,
          endDate,
        },
      });
    }
  }
}
