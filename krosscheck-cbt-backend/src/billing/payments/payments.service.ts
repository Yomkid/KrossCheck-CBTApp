import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import axios from 'axios';

@Injectable()
export class PaymentsService {
    private readonly paystackBaseUrl = 'https://api.paystack.co';
    private readonly secretKey = process.env.PAYSTACK_SECRET_KEY;

    constructor(private readonly prisma: PrismaService) { }

    /**
     * Initialize Paystack Payment
     */
    async initializePayment(invoiceId: string, userEmail: string) {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId },
            include: { subscription: { include: { plan: true } } },
        });

        if (!invoice) throw new BadRequestException('Invalid invoice ID');

        const amountKobo = Number(invoice.amount) * 100; // Paystack uses kobo

        const response = await axios.post(
            `${this.paystackBaseUrl}/transaction/initialize`,
            {
                email: userEmail,
                amount: amountKobo,
                metadata: {
                    invoiceId: invoice.id,
                    subscriptionId: invoice.subscriptionId,
                    planName: invoice.subscription.plan.name,
                },
            },
            {
                headers: {
                    Authorization: `Bearer ${this.secretKey}`,
                    'Content-Type': 'application/json',
                },
            },
        );

        const { authorization_url, reference } = response.data.data;

        // Save transaction reference
        await this.prisma.payment.create({
            data: {
                invoiceId: invoice.id,
                amount: invoice.amount,
                method: 'PAYSTACK',
                status: 'PENDING',
                transactionId: reference,
            },
        });

        return { authorization_url, reference };
    }

    /**
     * Verify Paystack Payment
     */
    async verifyPayment(reference: string) {
        const response = await axios.get(
            `${this.paystackBaseUrl}/transaction/verify/${reference}`,
            {
                headers: {
                    Authorization: `Bearer ${this.secretKey}`,
                },
            },
        );

        const data = response.data.data;

        if (data.status !== 'success') {
            throw new BadRequestException('Payment not successful');
        }

        // Update records
        const paymentRecord = await this.prisma.payment.findFirst({
            where: { transactionId: reference },
        });

        if (!paymentRecord) {
            throw new BadRequestException('Payment record not found');
        }

        const payment = await this.prisma.payment.update({
            where: { id: paymentRecord.id },
            data: { status: 'COMPLETED', processedAt: new Date() },
            include: { invoice: true },
        });

        await this.prisma.invoice.update({
            where: { id: payment.invoiceId },
            data: { status: 'PAID', paidAt: new Date() },
        });

        await this.prisma.subscription.update({
            where: { id: payment.invoice.subscriptionId },
            data: {
                status: 'ACTIVE',
                startDate: new Date(),
                endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)), // 1-month default
            },
        });

        return { message: 'Payment verified successfully' };
    }

    /**
 * Handle Paystack webhook events
 */
    async handleWebhookEvent(event: any) {
        const { event: eventType, data } = event;

        if (eventType === 'charge.success') {
            const reference = data.reference;
            const amount = data.amount / 100; // convert kobo to Naira

            // 1️⃣ Update Payment record
            const payment = await this.prisma.payment.updateMany({
                where: { transactionId: reference },
                data: {
                    status: 'COMPLETED',
                    processedAt: new Date(),
                },
            });

            // 2️⃣ Get invoice by reference
            const existingPayment = await this.prisma.payment.findFirst({
                where: { transactionId: reference },
                include: { invoice: true },
            });

            if (existingPayment?.invoiceId) {
                await this.prisma.invoice.update({
                    where: { id: existingPayment.invoiceId },
                    data: {
                        status: 'PAID',
                        paidAt: new Date(),
                    },
                });

                // 3️⃣ Activate subscription
                await this.prisma.subscription.update({
                    where: { id: existingPayment.invoice.subscriptionId },
                    data: {
                        status: 'ACTIVE',
                        startDate: new Date(),
                        endDate: new Date(
                            new Date().setMonth(new Date().getMonth() + 1)
                        ), // +1 month default
                    },
                });
            }

            console.log('✅ Payment verified via webhook:', reference);
        }

        if (eventType === 'charge.failed') {
            console.log('❌ Payment failed:', data.reference);
        }
    }

}
