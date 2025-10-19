import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import axios from 'axios';
import { randomBytes } from 'crypto';


@Injectable()
export class PaymentsService {
    private readonly paystackBaseUrl = 'https://api.paystack.co';
    private readonly secretKey = process.env.PAYSTACK_SECRET_KEY;

    constructor(private readonly prisma: PrismaService) { }

    /**
     * Initialize Paystack Payment
     */
    // payments.service.ts - Update initializePayment method

    async initializePayment(invoiceId: string, userEmail: string) {
        try {
            console.log('🔍 Initializing payment for invoice:', invoiceId);

            const invoice = await this.prisma.invoice.findUnique({
                where: { id: invoiceId },
                include: { subscription: { include: { plan: true } } },
            });

            if (!invoice) throw new BadRequestException('Invalid invoice ID');

            const amountKobo = Number(invoice.amount) * 100;
            const reference = `KC-${randomBytes(6).toString('hex')}`; // ✅ custom local reference

            console.log('💰 Amount (kobo):', amountKobo, '📎 Reference:', reference);

            // 1️⃣ Create local payment record first
            await this.prisma.payment.create({
                data: {
                    invoiceId: invoice.id,
                    amount: invoice.amount,
                    method: 'PAYSTACK',
                    status: 'PENDING',
                    reference: reference, // ✅ use same reference
                },
            });

            // 2️⃣ Initialize Paystack using that same reference
            const response = await axios.post(
                `${this.paystackBaseUrl}/transaction/initialize`,
                {
                    email: userEmail,
                    amount: amountKobo,
                    reference, // ✅ force this reference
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

            const { authorization_url } = response.data.data;
            console.log('✅ Payment initialized successfully:', { authorization_url, reference });

            return { authorization_url, reference };

        } catch (error) {
            console.error('❌ Payment initialization failed:', error);
            throw error;
        }
    }


    /**
     * Verify Paystack Payment
     */
    /**
 * Verify Paystack Payment (for frontend callback)
 */
    // async verifyPayment(reference: string) {
    //     try {
    //         const response = await axios.get(
    //             `${this.paystackBaseUrl}/transaction/verify/${reference}`,
    //             {
    //                 headers: {
    //                     Authorization: `Bearer ${this.secretKey}`,
    //                 },
    //             },
    //         );

    //         const data = response.data.data;

    //         if (data.status !== 'success') {
    //             throw new BadRequestException('Payment not successful');
    //         }

    //         // Check if already processed
    //         const existingPayment = await this.prisma.payment.findFirst({
    //             where: {
    //                 reference: reference,
    //                 status: 'COMPLETED'
    //             }
    //         });

    //         if (existingPayment) {
    //             return {
    //                 message: 'Payment already verified',
    //                 status: 'already_verified'
    //             };
    //         }

    //         // Process payment if not already done by webhook
    //         const result = await this.prisma.$transaction(async (tx) => {
    //             const paymentRecord = await tx.payment.findFirst({
    //                 where: {
    //                     reference: reference,
    //                     status: 'PENDING'
    //                 },
    //                 include: { invoice: true }
    //             });

    //             if (!paymentRecord) {
    //                 throw new BadRequestException('Payment record not found or already processed');
    //             }

    //             // Update payment
    //             const payment = await tx.payment.update({
    //                 where: { id: paymentRecord.id },
    //                 data: {
    //                     status: 'COMPLETED',
    //                     processedAt: new Date()
    //                 },
    //                 include: { invoice: true },
    //             });

    //             // Update invoice
    //             await tx.invoice.update({
    //                 where: { id: payment.invoiceId },
    //                 data: {
    //                     status: 'PAID',
    //                     paidAt: new Date()
    //                 },
    //             });

    //             // Update subscription
    //             await tx.subscription.update({
    //                 where: { id: payment.invoice.subscriptionId },
    //                 data: {
    //                     status: 'ACTIVE',
    //                     startDate: new Date(),
    //                     endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
    //                 },
    //             });

    //             return payment;
    //         });

    //         return {
    //             message: 'Payment verified successfully',
    //             status: 'verified',
    //             paymentId: result.id
    //         };

    //     } catch (error) {
    //         console.error('Payment verification error:', error);
    //         throw new BadRequestException(
    //             error.message || 'Payment verification failed'
    //         );
    //     }
    // }

    /**
 * Enhanced verifyPayment with better error handling and retry logic
 */
    async verifyPayment(reference: string) {
        console.log('🔍 Verifying Paystack reference:', reference);

        // Find local record
        let payment = await this.prisma.payment.findFirst({
            where: { reference: reference },
            include: { invoice: true },
        });

        // Retry once in case webhook or DB transaction hasn’t committed
        if (!payment) {
            console.warn('⚠️ Payment not found, retrying in 3s...');
            await new Promise(r => setTimeout(r, 3000));
            payment = await this.prisma.payment.findFirst({
                where: { reference: reference },
                include: { invoice: true },
            });
        }

        if (!payment) throw new BadRequestException(`Payment record not found for ${reference}`);

        // Check Paystack verification
        const verifyResponse = await axios.get(
            `${this.paystackBaseUrl}/transaction/verify/${reference}`,
            { headers: { Authorization: `Bearer ${this.secretKey}` } },
        );

        const data = verifyResponse.data.data;
        const status = data.status;

        if (status === 'success') {
            await this.prisma.payment.update({
                where: { id: payment.id },
                data: {
                    status: 'COMPLETED',
                    processedAt: new Date(),
                },
            });

            return { message: 'Payment verified successfully', status: 'verified' };
        }

        if (payment.status === 'COMPLETED') {
            return { message: 'Payment already verified', status: 'already_verified' };
        }

        if (status === 'pending') {
            return { message: 'Payment still processing', status: 'processing' };
        }

        throw new BadRequestException('Payment verification failed');
    }


    /**
     * Process payment verification and activate subscription
     */
    // private async processPaymentVerification(reference: string, paystackData: any) {
    //     try {
    //         const result = await this.prisma.$transaction(async (tx) => {
    //             const paymentRecord = await tx.payment.findFirst({
    //                 where: {
    //                     reference: reference,
    //                     status: 'PENDING'
    //                 },
    //                 include: { invoice: true }
    //             });

    //             if (!paymentRecord) {
    //                 throw new BadRequestException('Payment record not found or already processed');
    //             }

    //             // Update payment
    //             const payment = await tx.payment.update({
    //                 where: { id: paymentRecord.id },
    //                 data: {
    //                     status: 'COMPLETED',
    //                     processedAt: new Date()
    //                 },
    //                 include: { invoice: true },
    //             });

    //             // Update invoice
    //             await tx.invoice.update({
    //                 where: { id: payment.invoiceId },
    //                 data: {
    //                     status: 'PAID',
    //                     paidAt: new Date()
    //                 },
    //             });

    //             // Update subscription
    //             await tx.subscription.update({
    //                 where: { id: payment.invoice.subscriptionId },
    //                 data: {
    //                     status: 'ACTIVE',
    //                     startDate: new Date(),
    //                     endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
    //                 },
    //             });

    //             return payment;
    //         });

    //         console.log(`✅ Payment fully processed: ${reference}`);
    //         return {
    //             message: 'Payment verified successfully',
    //             status: 'verified',
    //             paymentId: result.id
    //         };

    //     } catch (error) {
    //         console.error('❌ Payment processing error:', error);
    //         throw new BadRequestException('Payment verification failed during processing');
    //     }
    // }

    /**
 * Process payment verification and activate subscription - FIXED VERSION
 */
    private async processPaymentVerification(reference: string, paystackData: any) {
        try {
            console.log(`🔍 Processing payment verification for: ${reference}`);

            const result = await this.prisma.$transaction(async (tx) => {
                // 1. First check if payment exists in ANY state
                const paymentRecord = await tx.payment.findFirst({
                    where: {
                        reference: reference
                    },
                    include: {
                        invoice: {
                            include: {
                                subscription: true
                            }
                        }
                    }
                });

                console.log(`📊 Payment record found:`, {
                    exists: !!paymentRecord,
                    id: paymentRecord?.id,
                    currentStatus: paymentRecord?.status,
                    invoiceId: paymentRecord?.invoiceId,
                    subscriptionId: paymentRecord?.invoice?.subscriptionId
                });

                if (!paymentRecord) {
                    console.log(`❌ No payment record found for reference: ${reference}`);
                    throw new BadRequestException('Payment record not found');
                }

                // 2. Check if already completed (by webhook)
                if (paymentRecord.status === 'COMPLETED') {
                    console.log(`✅ Payment already completed via webhook: ${reference}`);

                    // Return success without updating
                    return {
                        payment: paymentRecord,
                        invoice: paymentRecord.invoice,
                        subscription: paymentRecord.invoice.subscription,
                        alreadyProcessed: true
                    };
                }

                // 3. Check if still pending
                if (paymentRecord.status !== 'PENDING') {
                    console.log(`❌ Payment in unexpected state: ${paymentRecord.status}`);
                    throw new BadRequestException(`Payment is in ${paymentRecord.status} state`);
                }

                // 4. Update payment
                console.log(`📝 Updating payment to COMPLETED...`);
                const payment = await tx.payment.update({
                    where: { id: paymentRecord.id },
                    data: {
                        status: 'COMPLETED',
                        processedAt: new Date()
                    },
                    include: { invoice: true },
                });

                console.log(`✅ Payment updated:`, {
                    id: payment.id,
                    newStatus: payment.status
                });

                // 5. Update invoice
                console.log(`📝 Updating invoice to PAID...`);
                const invoice = await tx.invoice.update({
                    where: { id: payment.invoiceId },
                    data: {
                        status: 'PAID',
                        paidAt: new Date()
                    },
                });

                console.log(`✅ Invoice updated:`, {
                    id: invoice.id,
                    newStatus: invoice.status
                });

                // 6. Update subscription
                console.log(`📝 Activating subscription...`);
                const subscription = await tx.subscription.update({
                    where: { id: payment.invoice.subscriptionId },
                    data: {
                        status: 'ACTIVE',
                        startDate: new Date(),
                        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                    },
                });

                console.log(`✅ Subscription activated:`, {
                    id: subscription.id,
                    newStatus: subscription.status
                });

                return {
                    payment,
                    invoice,
                    subscription,
                    alreadyProcessed: false
                };
            });

            console.log(`✅ Payment fully processed: ${reference}`);

            if (result.alreadyProcessed) {
                return {
                    message: 'Payment already verified and processed',
                    status: 'already_verified',
                    paymentId: result.payment.id
                };
            }

            return {
                message: 'Payment verified successfully',
                status: 'verified',
                paymentId: result.payment.id
            };

        } catch (error) {
            console.error('❌ Payment processing error:', error);

            // Check if it's a "already processed" scenario
            if (error.message.includes('already processed') || error.message.includes('already verified')) {
                throw new BadRequestException('Payment already processed');
            }

            throw new BadRequestException('Payment verification failed during processing');
        }
    }

    /**
  * Handle Paystack webhook events
  */
    /**
 * Handle Paystack webhook events
 */
    // async handleWebhookEvent(event: any) {
    //     const { event: eventType, data } = event;

    //     console.log(`🔄 Webhook Received - Event: ${eventType}, Reference: ${data.reference}`);
    //     console.log('📦 Full webhook data:', JSON.stringify(event, null, 2));

    //     if (eventType === 'charge.success') {
    //         try {
    //             const reference = data.reference;
    //             const amount = data.amount / 100;

    //             console.log(`🔍 Processing charge.success for reference: ${reference}`);

    //             // 1️⃣ First, check if payment exists at all
    //             const anyPayment = await this.prisma.payment.findFirst({
    //                 where: { reference: reference }
    //             });

    //             console.log(`📊 Payment lookup result:`, anyPayment);

    //             if (!anyPayment) {
    //                 console.log(`❌ No payment found with reference: ${reference}`);
    //                 return { status: 'payment_not_found' };
    //             }

    //             // 2️⃣ Check if already completed
    //             if (anyPayment.status === 'COMPLETED') {
    //                 console.log(`✅ Payment already completed: ${reference}`);
    //                 return { status: 'already_processed' };
    //             }

    //             // 3️⃣ Update Payment record
    //             console.log(`🔄 Updating payment status to COMPLETED: ${reference}`);
    //             const paymentUpdate = await this.prisma.payment.updateMany({
    //                 where: {
    //                     reference: reference,
    //                     status: 'PENDING'
    //                 },
    //                 data: {
    //                     status: 'COMPLETED',
    //                     processedAt: new Date(),
    //                 },
    //             });

    //             console.log(`📊 Payment update result:`, paymentUpdate);

    //             if (paymentUpdate.count === 0) {
    //                 console.log(`❌ No pending payment updated for: ${reference}`);
    //                 return { status: 'no_pending_payment_updated' };
    //             }

    //             // 4️⃣ Get invoice by reference
    //             const existingPayment = await this.prisma.payment.findFirst({
    //                 where: { reference: reference },
    //                 include: {
    //                     invoice: {
    //                         include: {
    //                             subscription: true
    //                         }
    //                     }
    //                 },
    //             });

    //             console.log(`📊 Payment with invoice:`, existingPayment);

    //             if (!existingPayment?.invoiceId) {
    //                 console.log(`❌ No invoice found for payment: ${reference}`);
    //                 return { status: 'invoice_not_found' };
    //             }

    //             // 5️⃣ Update Invoice
    //             console.log(`🔄 Updating invoice to PAID: ${existingPayment.invoiceId}`);
    //             const invoiceUpdate = await this.prisma.invoice.update({
    //                 where: { id: existingPayment.invoiceId },
    //                 data: {
    //                     status: 'PAID',
    //                     paidAt: new Date(),
    //                 },
    //             });

    //             console.log(`📊 Invoice update result:`, invoiceUpdate);

    //             // 6️⃣ Activate subscription
    //             console.log(`🔄 Activating subscription: ${existingPayment.invoice.subscriptionId}`);
    //             const subscriptionUpdate = await this.prisma.subscription.update({
    //                 where: { id: existingPayment.invoice.subscriptionId },
    //                 data: {
    //                     status: 'ACTIVE',
    //                     startDate: new Date(),
    //                     endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
    //                 },
    //             });

    //             console.log(`📊 Subscription update result:`, subscriptionUpdate);
    //             console.log(`✅ SUCCESS: Payment fully processed via webhook: ${reference}`);

    //             return { status: 'success' };

    //         } catch (error) {
    //             console.error('❌ Webhook processing error:', error);
    //             console.error('Error details:', error.message);
    //             console.error('Error stack:', error.stack);
    //             return { status: 'error', error: error.message };
    //         }
    //     }

    //     if (eventType === 'charge.failed') {
    //         console.log('❌ Payment failed:', data.reference);
    //         // Handle failed payment
    //         await this.prisma.payment.updateMany({
    //             where: { reference: data.reference },
    //             data: { status: 'FAILED' }
    //         });
    //     }

    //     console.log(`ℹ️  Webhook event ignored: ${eventType}`);
    //     return { status: 'ignored' };
    // }

    // payments.service.ts - Update handleWebhookEvent method
    async handleWebhookEvent(event: any) {
        const { event: eventType, data } = event;

        console.log('🔄 WEBHOOK STARTED ======================');
        console.log(`📅 Time: ${new Date().toISOString()}`);
        console.log(`🎯 Event: ${eventType}`);
        console.log(`🔗 Reference: ${data.reference}`);
        console.log(`💰 Amount: ${data.amount}`);
        console.log(`📊 Metadata:`, data.metadata);
        console.log('========================================');

        if (eventType === 'charge.success') {
            try {
                const reference = data.reference;
                const amount = data.amount / 100;

                console.log(`🔍 Looking up payment with reference: ${reference}`);

                // 1️⃣ Find the payment with related data
                const payment = await this.prisma.payment.findFirst({
                    where: {
                        reference: reference
                    },
                    include: {
                        invoice: {
                            include: {
                                subscription: {
                                    include: {
                                        plan: true
                                    }
                                }
                            }
                        }
                    }
                });

                console.log(`📊 Payment lookup result:`, {
                    found: !!payment,
                    paymentId: payment?.id,
                    currentStatus: payment?.status,
                    invoiceId: payment?.invoiceId,
                    subscriptionId: payment?.invoice?.subscriptionId
                });

                if (!payment) {
                    console.log(`❌ No payment found with reference: ${reference}`);
                    // Try to create payment record if missing?
                    return { status: 'payment_not_found' };
                }

                // 2️⃣ Check if already completed
                // In handleWebhookEvent method - add this check
                if (payment.status === 'COMPLETED') {
                    console.log(`✅ Payment already completed via previous webhook: ${reference}`);

                    // Check if subscription is active
                    if (payment.invoice.subscription.status !== 'ACTIVE') {
                        console.log(`🔄 Subscription not active, activating...`);
                        // Activate subscription if webhook processed payment but not subscription
                        await this.prisma.$transaction(async (tx) => {
                            await tx.subscription.update({
                                where: { id: payment.invoice.subscriptionId },
                                data: {
                                    status: 'ACTIVE',
                                    startDate: new Date(),
                                    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                                },
                            });
                        });
                    }

                    return { status: 'already_processed' };
                }

                // 3️⃣ Process in transaction
                console.log(`🔄 Starting database transaction...`);

                const result = await this.prisma.$transaction(async (tx) => {
                    // Update payment
                    console.log(`📝 Updating payment status to COMPLETED...`);
                    const updatedPayment = await tx.payment.update({
                        where: { id: payment.id },
                        data: {
                            status: 'COMPLETED',
                            processedAt: new Date(),
                        },
                    });

                    console.log(`✅ Payment updated:`, {
                        id: updatedPayment.id,
                        newStatus: updatedPayment.status
                    });

                    // Update invoice
                    console.log(`📝 Updating invoice status to PAID...`);
                    const updatedInvoice = await tx.invoice.update({
                        where: { id: payment.invoiceId },
                        data: {
                            status: 'PAID',
                            paidAt: new Date(),
                        },
                    });

                    console.log(`✅ Invoice updated:`, {
                        id: updatedInvoice.id,
                        newStatus: updatedInvoice.status
                    });

                    // Update subscription
                    console.log(`📝 Activating subscription...`);
                    const updatedSubscription = await tx.subscription.update({
                        where: { id: payment.invoice.subscriptionId },
                        data: {
                            status: 'ACTIVE',
                            startDate: new Date(),
                            endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                        },
                    });

                    console.log(`✅ Subscription activated:`, {
                        id: updatedSubscription.id,
                        newStatus: updatedSubscription.status
                    });

                    return {
                        payment: updatedPayment,
                        invoice: updatedInvoice,
                        subscription: updatedSubscription
                    };
                });

                console.log(`🎉 WEBHOOK SUCCESS: All updates completed for ${reference}`);
                console.log('========================================');

                return { status: 'success', data: result };

            } catch (error) {
                console.error('💥 WEBHOOK ERROR:', error);
                console.error('Error details:', error.message);
                console.error('Stack trace:', error.stack);
                console.log('========================================');

                return { status: 'error', error: error.message };
            }
        }

        console.log(`ℹ️  Webhook event ignored: ${eventType}`);
        return { status: 'ignored' };
    }

}
