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
    /**
 * Verify Paystack Payment (for frontend callback)
 */
    async verifyPayment(reference: string) {
        try {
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

            // Check if already processed
            const existingPayment = await this.prisma.payment.findFirst({
                where: {
                    transactionId: reference,
                    status: 'COMPLETED'
                }
            });

            if (existingPayment) {
                return {
                    message: 'Payment already verified',
                    status: 'already_verified'
                };
            }

            // Process payment if not already done by webhook
            const result = await this.prisma.$transaction(async (tx) => {
                const paymentRecord = await tx.payment.findFirst({
                    where: {
                        transactionId: reference,
                        status: 'PENDING'
                    },
                    include: { invoice: true }
                });

                if (!paymentRecord) {
                    throw new BadRequestException('Payment record not found or already processed');
                }

                // Update payment
                const payment = await tx.payment.update({
                    where: { id: paymentRecord.id },
                    data: {
                        status: 'COMPLETED',
                        processedAt: new Date()
                    },
                    include: { invoice: true },
                });

                // Update invoice
                await tx.invoice.update({
                    where: { id: payment.invoiceId },
                    data: {
                        status: 'PAID',
                        paidAt: new Date()
                    },
                });

                // Update subscription
                await tx.subscription.update({
                    where: { id: payment.invoice.subscriptionId },
                    data: {
                        status: 'ACTIVE',
                        startDate: new Date(),
                        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                    },
                });

                return payment;
            });

            return {
                message: 'Payment verified successfully',
                status: 'verified',
                paymentId: result.id
            };

        } catch (error) {
            console.error('Payment verification error:', error);
            throw new BadRequestException(
                error.message || 'Payment verification failed'
            );
        }
    }

    /**
  * Handle Paystack webhook events
  */
    /**
 * Handle Paystack webhook events
 */
    async handleWebhookEvent(event: any) {
        const { event: eventType, data } = event;

        console.log(`🔄 Webhook Received - Event: ${eventType}, Reference: ${data.reference}`);
        console.log('📦 Full webhook data:', JSON.stringify(event, null, 2));

        if (eventType === 'charge.success') {
            try {
                const reference = data.reference;
                const amount = data.amount / 100;

                console.log(`🔍 Processing charge.success for reference: ${reference}`);

                // 1️⃣ First, check if payment exists at all
                const anyPayment = await this.prisma.payment.findFirst({
                    where: { transactionId: reference }
                });

                console.log(`📊 Payment lookup result:`, anyPayment);

                if (!anyPayment) {
                    console.log(`❌ No payment found with reference: ${reference}`);
                    return { status: 'payment_not_found' };
                }

                // 2️⃣ Check if already completed
                if (anyPayment.status === 'COMPLETED') {
                    console.log(`✅ Payment already completed: ${reference}`);
                    return { status: 'already_processed' };
                }

                // 3️⃣ Update Payment record
                console.log(`🔄 Updating payment status to COMPLETED: ${reference}`);
                const paymentUpdate = await this.prisma.payment.updateMany({
                    where: {
                        transactionId: reference,
                        status: 'PENDING'
                    },
                    data: {
                        status: 'COMPLETED',
                        processedAt: new Date(),
                    },
                });

                console.log(`📊 Payment update result:`, paymentUpdate);

                if (paymentUpdate.count === 0) {
                    console.log(`❌ No pending payment updated for: ${reference}`);
                    return { status: 'no_pending_payment_updated' };
                }

                // 4️⃣ Get invoice by reference
                const existingPayment = await this.prisma.payment.findFirst({
                    where: { transactionId: reference },
                    include: {
                        invoice: {
                            include: {
                                subscription: true
                            }
                        }
                    },
                });

                console.log(`📊 Payment with invoice:`, existingPayment);

                if (!existingPayment?.invoiceId) {
                    console.log(`❌ No invoice found for payment: ${reference}`);
                    return { status: 'invoice_not_found' };
                }

                // 5️⃣ Update Invoice
                console.log(`🔄 Updating invoice to PAID: ${existingPayment.invoiceId}`);
                const invoiceUpdate = await this.prisma.invoice.update({
                    where: { id: existingPayment.invoiceId },
                    data: {
                        status: 'PAID',
                        paidAt: new Date(),
                    },
                });

                console.log(`📊 Invoice update result:`, invoiceUpdate);

                // 6️⃣ Activate subscription
                console.log(`🔄 Activating subscription: ${existingPayment.invoice.subscriptionId}`);
                const subscriptionUpdate = await this.prisma.subscription.update({
                    where: { id: existingPayment.invoice.subscriptionId },
                    data: {
                        status: 'ACTIVE',
                        startDate: new Date(),
                        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                    },
                });

                console.log(`📊 Subscription update result:`, subscriptionUpdate);
                console.log(`✅ SUCCESS: Payment fully processed via webhook: ${reference}`);

                return { status: 'success' };

            } catch (error) {
                console.error('❌ Webhook processing error:', error);
                console.error('Error details:', error.message);
                console.error('Error stack:', error.stack);
                return { status: 'error', error: error.message };
            }
        }

        if (eventType === 'charge.failed') {
            console.log('❌ Payment failed:', data.reference);
            // Handle failed payment
            await this.prisma.payment.updateMany({
                where: { transactionId: data.reference },
                data: { status: 'FAILED' }
            });
        }

        console.log(`ℹ️  Webhook event ignored: ${eventType}`);
        return { status: 'ignored' };
    }

}
