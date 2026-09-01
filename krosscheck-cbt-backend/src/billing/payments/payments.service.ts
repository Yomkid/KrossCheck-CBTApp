import { Injectable, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ReferralService } from '../../referral/referral.service';
import axios from 'axios';
import { randomBytes } from 'crypto';
import * as https from 'https';

@Injectable()
export class PaymentsService {
    private readonly logger = new Logger(PaymentsService.name);
    private readonly paystackBaseUrl = 'https://api.paystack.co';
    private readonly secretKey = process.env.PAYSTACK_SECRET_KEY;


    // Create a custom HTTPS agent with more compatible SSL settings
    private readonly httpsAgent = new https.Agent({
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2', // Force minimum TLS 1.2
        maxVersion: 'TLSv1.3', // Allow up to TLS 1.3
    });

    constructor(
        private readonly prisma: PrismaService,
        private readonly referralService: ReferralService, // ← add
    ) { }

    // 🔥 ADD THIS METHOD: Generate professional invoice numbers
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

    /**
     * 🔹 STEP 1: Initialize a new payment
     */
    async initializePayment(invoiceId: string, userId: string, userEmail: string) {
        this.logger.log(`💰 Initializing payment for invoice ${invoiceId}`);

        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId },
            include: { subscription: { include: { plan: true } } },
        });

        if (!invoice) {
            throw new BadRequestException(
                'Invalid invoice ID',
            );
        }

        if (invoice.status === 'PAID') {
            throw new BadRequestException(
                'This invoice has already been paid',
            );
        }

        if (invoice.subscription.status === 'ACTIVE') {
            throw new BadRequestException(
                'This subscription is already active',
            );
        }
        const amountKobo = Math.round(Number(invoice.amount) * 100);
        const clientRef = `KC-${randomBytes(6).toString('hex')}`;

        try {
            // Initialize Paystack transaction with custom HTTPS agent
            const response = await axios.post(
                `${this.paystackBaseUrl}/transaction/initialize`,
                {
                    email: userEmail,
                    amount: amountKobo,
                    reference: clientRef,
                    callback_url: `${process.env.FRONTEND_URL}/verify-payment?ref=${clientRef}`,
                    metadata: {
                        invoiceId: invoice.id,
                        invoiceNumber: invoice.invoiceNumber, // Include invoice number in metadata
                        subscriptionId: invoice.subscriptionId,
                        planName: invoice.subscription.plan.name,
                    },
                },
                {
                    headers: {
                        Authorization: `Bearer ${this.secretKey}`,
                        'Content-Type': 'application/json',
                    },
                    httpsAgent: this.httpsAgent, // Use custom HTTPS agent
                    timeout: 30000, // 30 second timeout
                },
            );

            const paystackData = response.data.data;
            const reference = paystackData.reference;

            // Store payment record in database
            const payment = await this.prisma.payment.create({
                data: {
                    reference,
                    amount: invoice.amount,
                    status: 'PENDING',
                    method: 'PAYSTACK',
                    invoiceId: invoice.id,
                },
            });

            this.logger.debug(`✅ Payment record created with ref ${reference}`);
            return { authorization_url: paystackData.authorization_url, reference };

        } catch (error) {
            this.logger.error(`❌ Paystack initialization failed: ${error.message}`);

            // Provide more helpful error messages
            if (error.code === 'EPROTO' || error.code === 'ECONNRESET') {
                throw new BadRequestException(
                    'Unable to connect to payment provider. Please check your network connection and try again.'
                );
            }

            if (error.response) {
                throw new BadRequestException(
                    `Payment initialization failed: ${error.response.data?.message || 'Unknown error'}`
                );
            }

            throw new BadRequestException('Payment initialization failed. Please try again.');
        }
    }

    /**
     * 🔹 Create Invoice with Payment (if you create invoices here)
     */
    async createInvoiceWithPayment(subscriptionId: string, amount: number, userEmail: string) {
        // Generate invoice number
        const invoiceNumber = await this.generateInvoiceNumber();

        // Create invoice
        const invoice = await this.prisma.invoice.create({
            data: {
                subscriptionId,
                invoiceNumber, // Include the generated invoice number
                amount,
                currency: 'NGN',
                dueDate: new Date(),
                status: 'PENDING',
            },
        });

        this.logger.log(`✅ Invoice created: ${invoice.invoiceNumber}`);

        // Initialize payment for this invoice
        return this.initializePayment(invoice.id, subscriptionId, userEmail);
    }

    /**
     * 🔹 STEP 2: Verify payment manually (frontend redirect)
     */
    async verifyPayment(reference: string) {
        const payment = await this.prisma.payment.findUnique({
            where: { reference },
            include: { invoice: { include: { subscription: true } } },
        });

        if (!payment) {
            this.logger.warn(`❌ Payment record not found for ref ${reference}`);
            throw new BadRequestException('Payment record not found');
        }

        this.logger.log(`🔍 Verifying payment reference: ${reference} for invoice: ${payment.invoice.invoiceNumber}`);

        try {
            // Check with Paystack API
            const verifyResponse = await axios.get(
                `${this.paystackBaseUrl}/transaction/verify/${reference}`,
                {
                    headers: { Authorization: `Bearer ${this.secretKey}` },
                    httpsAgent: this.httpsAgent,
                    timeout: 30000,
                },
            );

            const paystackData = verifyResponse.data.data;
            if (paystackData.status !== 'success') {
                this.logger.warn(`⚠️ Payment not successful for ${reference}`);
                throw new BadRequestException('Payment not successful');
            }

            // Process verified payment
            const result = await this.processPaymentVerification(reference, paystackData);

            return {
                message: 'Payment verified successfully',
                status: result.status,
                paymentId: result.paymentId,
                invoiceNumber: payment.invoice.invoiceNumber, // Return invoice number
            };
        } catch (error) {
            this.logger.error(`❌ Payment verification failed: ${error.message}`);

            if (error.code === 'EPROTO' || error.code === 'ECONNRESET') {
                throw new BadRequestException(
                    'Unable to verify payment. Please try again or contact support.'
                );
            }

            throw error;
        }
    }

    /**
     * 🔹 STEP 3: Handle Paystack Webhook events
     */
    async handleWebhookEvent(event: any) {
        const { event: eventType, data } = event;
        const reference = data.reference;

        this.logger.log(`📩 Webhook received: ${eventType} | Ref: ${reference}`);

        if (eventType !== 'charge.success') {
            this.logger.debug(`ℹ️ Webhook ignored (event: ${eventType})`);
            return { status: 'ignored' };
        }

        try {
            const result = await this.processPaymentVerification(reference, data);
            this.logger.log(`✅ Webhook processed successfully for ${reference}`);
            return { status: 'success', data: result };
        } catch (error) {
            this.logger.error(`💥 Webhook error for ${reference}: ${error.message}`);
            return { status: 'error', error: error.message };
        }
    }

    /**
     * 🔹 STEP 4: Core payment update logic (DB transaction)
     */
    private async processPaymentVerification(reference: string, paystackData: any) {
        const result = await this.prisma.$transaction(async (tx) => {
            const paymentRecord = await tx.payment.findUnique({
                where: { reference },
                include: { invoice: { include: { subscription: true } } },
            });
            if (!paymentRecord) throw new BadRequestException('Payment record not found');

            if (paymentRecord.status === 'COMPLETED') {
                return { paymentId: paymentRecord.id, status: 'already_verified', invoiceNumber: paymentRecord.invoice.invoiceNumber };
            }

            if (!paymentRecord) {
                throw new BadRequestException(
                    'Payment record not found',
                );
            }

            if (paymentRecord.status === 'COMPLETED') {
                return {
                    paymentId: paymentRecord.id,
                    status: 'already_verified',
                    invoiceNumber:
                        paymentRecord.invoice.invoiceNumber,
                };
            }

            // Invoice was already settled by another payment attempt
            if (paymentRecord.invoice.status === 'PAID') {
                return {
                    paymentId: paymentRecord.id,
                    status: 'already_verified',
                    invoiceNumber:
                        paymentRecord.invoice.invoiceNumber,
                };
            }

            const updatedPayment = await tx.payment.update({
                where: { id: paymentRecord.id },
                data: { status: 'COMPLETED', paidAt: new Date(), processedAt: new Date() },
            });
            await tx.invoice.update({
                where: { id: paymentRecord.invoiceId },
                data: { status: 'PAID', paidAt: new Date() },
            });
            await tx.subscription.update({
                where: { id: paymentRecord.invoice.subscriptionId },
                data: { status: 'ACTIVE', startDate: new Date(), endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)) },
            });

            // Subscription.userId is nullable (org subs have none) — referral only applies to user subs.
            return {
                paymentId: updatedPayment.id,
                status: 'verified',
                invoiceNumber: paymentRecord.invoice.invoiceNumber,
                referralData: paymentRecord.invoice.subscription.userId
                    ? { refereeId: paymentRecord.invoice.subscription.userId, sourceReference: paymentRecord.invoiceId, grossAmount: Number(paymentRecord.invoice.amount) }
                    : null,
            };
        });

        if (result.status === 'verified' && result.referralData) {
            try {
                await this.referralService.processCommission({
                    refereeId: result.referralData.refereeId,
                    serviceKey: 'CBT_SUBSCRIPTION',
                    sourceReference: result.referralData.sourceReference,
                    grossAmount: result.referralData.grossAmount,
                });
            } catch (error) {
                // Never let a referral failure surface as a broken payment — log and reconcile manually.
                this.logger.error(`Referral commission failed for ${reference}: ${error.message}`, error.stack);
            }
        }

        return result;
    }
    async getPaymentHistory(userId: string, orgId?: string) {
        const payments = await this.prisma.payment.findMany({
            where: {
                invoice: {
                    subscription: {
                        OR: [
                            { userId },
                            { orgId },
                        ],
                    },
                },
            },
            include: {
                invoice: {
                    include: {
                        subscription: {
                            include: {
                                plan: true,
                                user: {
                                    select: {
                                        id: true,
                                        firstName: true,
                                        lastName: true,
                                        email: true,
                                    },
                                },
                                org: {
                                    select: {
                                        id: true,
                                        name: true,
                                        slug: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return payments;
    }

    async getPaymentById(paymentId: string, userId: string, orgId?: string) {
        const payment = await this.prisma.payment.findFirst({
            where: {
                id: paymentId,
                invoice: {
                    subscription: {
                        OR: [
                            { userId },
                            { orgId },
                        ],
                    },
                },
            },
            include: {
                invoice: {
                    include: {
                        subscription: {
                            include: {
                                plan: true,
                            },
                        },
                    },
                },
            },
        });

        if (!payment) {
            throw new NotFoundException('Payment not found');
        }

        return payment;
    }
}