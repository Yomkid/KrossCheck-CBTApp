import {
  Controller,
  Post,
  Req,
  Headers,
  UnauthorizedException,
  Logger,
  HttpCode,
} from '@nestjs/common';
import { WalletService } from '../wallet/wallet.service';
import { ServicesService } from '../multiservice/services.service';
import { PaymentsService } from '../billing/payments/payments.service';
import { PrismaService } from '../prisma/prisma.service';
import { CourseService } from '../elearning/courses/courses.service';
import { ProjecthubService } from '../projecthub/projecthub.service';
import { TransactionCategory } from '@prisma/client';
import * as crypto from 'crypto';
import { Request } from 'express';

@Controller('webhook')
export class UnifiedWebhookController {
  private readonly logger = new Logger(UnifiedWebhookController.name);

  constructor(
    private readonly walletService: WalletService,
    private readonly servicesService: ServicesService,
    private readonly paymentsService: PaymentsService,
    private readonly prisma: PrismaService,
    private readonly courseService: CourseService,
    private readonly projecthubService: ProjecthubService,
  ) { }

  @Post('/')  // Handles /api/webhook
  @HttpCode(200)
  async handleGenericWebhook(
    @Req() req: Request,
    @Headers('x-paystack-signature') signature: string,
  ) {
    // Call the same logic
    return this.handlePaystackWebhook(req, signature);
  }


  @Post('paystack')
  @HttpCode(200)
  async handlePaystackWebhook(
    @Req() req: Request,
    @Headers('x-paystack-signature') signature: string,
  ) {
    const secret = process.env.PAYSTACK_SECRET_KEY;

    if (!secret) {
      this.logger.error('PAYSTACK_SECRET_KEY is missing');
      throw new UnauthorizedException('Server configuration error');
    }

    if (!signature) {
      this.logger.warn('Missing Paystack signature');
      throw new UnauthorizedException('Missing signature');
    }

    /* ============================
       RAW BODY
    ============================ */
    const rawBody = req.body as Buffer;

    if (!Buffer.isBuffer(rawBody)) {
      this.logger.error('Raw body is not a buffer');
      throw new UnauthorizedException('Invalid payload');
    }

    /* ============================
       SIGNATURE VERIFICATION
    ============================ */
    const hash = crypto
      .createHmac('sha512', secret)
      .update(rawBody)
      .digest('hex');

    if (hash !== signature) {
      this.logger.warn('Invalid Paystack signature');
      throw new UnauthorizedException('Invalid signature');
    }

    /* ============================
       PARSE EVENT
    ============================ */
    const event = JSON.parse(rawBody.toString());
    const eventType = event.event;
    const data = event.data;
    const metadata = data?.metadata || {};

    this.logger.log(`📩 Paystack Event: ${eventType}`);

    /* ============================
       EVENT ROUTER
    ============================ */
    try {
      switch (true) {

        /* 💰 WALLET FUNDING */
        case metadata.type === 'wallet_funding':
          await this.handleWalletFunding(data, metadata);
          break;

        /* 🔑 PIN PURCHASE */
        case metadata.type === 'pin_purchase':
          await this.handlePinPurchase(data, metadata);
          break;

        /* 🏗️ PROJECT HUB PURCHASE */
        case metadata.type === 'PROJECT_HUB_PURCHASE':
          await this.handleProjectHubPurchase(data, metadata);
          break;

        /* 💳 INVOICE / PLATFORM PAYMENTS */
        case !!metadata.invoiceId || metadata.paymentType === 'invoice':
          await this.handlePaymentWebhook(event);
          break;

        /* 🏦 TRANSFERS / PAYOUTS */
        case eventType.startsWith('transfer.'):
          await this.handleTransferWebhook(event);
          break;

        /* 🔁 SUBSCRIPTIONS */
        case eventType.startsWith('subscription.'):
          await this.handlePaymentWebhook(event);
          break;

        /* 📦 PAYMENT REQUESTS */
        case eventType.startsWith('paymentrequest.'):
          await this.handlePaymentWebhook(event);
          break;

        /* 🔁 REFUNDS / REVERSALS */
        case eventType.startsWith('refund.'):
          await this.handlePaymentWebhook(event);
          break;

        case metadata.type === 'course_enrollment':
          await this.handleCourseEnrollment(data, metadata);
          break;

        /* ⚠️ FALLBACK */
        default:
          this.logger.warn(
            `Unhandled Paystack event: ${eventType} | metadata: ${JSON.stringify(metadata)}`,
          );
      }
    } catch (error) {
      this.logger.error(
        `❌ Webhook processing failed: ${error.message}`,
        error.stack,
      );

      // Always return 200 to avoid Paystack retry storm
      return { status: false, message: 'Webhook received, processing failed' };
    }

    return { status: true, message: 'Webhook processed successfully' };
  }

  /* ============================
     DOMAIN HANDLERS
  ============================ */

  private async handlePaymentWebhook(event: any): Promise<void> {
    this.logger.log('💳 Processing payment webhook');
    await this.paymentsService.handleWebhookEvent(event);
  }

  private async handleWalletFunding(data: any, metadata: any): Promise<void> {
    this.logger.log('💰 Processing wallet funding');
    await this.walletService.credit({
      userId: metadata.userId,
      amount: data.amount / 100,
      reference: data.reference,
      category: TransactionCategory.WALLET_FUNDING,
      narration: 'Wallet funding via Paystack',
      meta: data,
    });
  }

  private async handlePinPurchase(data: any, metadata: any): Promise<void> {
    this.logger.log('🔑 Processing PIN purchase');
    await this.servicesService.completePurchaseAfterPayment(metadata, data);
  }

  private async handleTransferWebhook(event: any): Promise<void> {
    this.logger.log('🏦 Processing transfer webhook');
    // TODO: implement transfer logic
  }

  private async handleCourseEnrollment(data: any, metadata: any): Promise<void> {
    this.logger.log('📚 Processing course enrollment payment');
    const { courseId, userId, reference } = metadata;

    // Verify payment is successful
    if (data.status !== 'success') {
      this.logger.warn(`Payment for course ${courseId} failed: ${data.reference}`);
      return;
    }

    // Idempotency: check if already enrolled
    const existing = await this.prisma.courseEnrollment.findFirst({
      where: { courseId, userId },
    });
    if (existing) {
      this.logger.log(`User ${userId} already enrolled in course ${courseId}`);
      return;
    }

    // Create enrollment
    await this.courseService.enrollInPublicCourse(courseId, userId);

    // Optionally: credit the course owner's wallet (if needed)
    // await this.walletService.credit({ ... });

    this.logger.log(`✅ User ${userId} enrolled in course ${courseId} via Paystack`);
  }

  /* ============================
    🏗️ PROJECT HUB PURCHASE HANDLER
 ============================ */
  private async handleProjectHubPurchase(data: any, metadata: any): Promise<void> {
    this.logger.log('🏗️ Processing Project Hub purchase');

    const { orderId, paymentId, userId } = metadata;

    // Verify payment is successful
    if (data.status !== 'success') {
      this.logger.warn(`Project Hub payment failed for order ${orderId}: ${data.reference}`);
      return;
    }

    try {
      // Find the payment record
      const payment = await this.prisma.hubPayment.findUnique({
        where: { id: paymentId },
        include: { order: true },
      });

      if (!payment) {
        this.logger.warn(`Payment record not found: ${paymentId}`);
        return;
      }

      // Check if already processed
      if (payment.status === 'RELEASED') {
        this.logger.log(`Payment ${paymentId} already processed`);
        return;
      }

      // Activate the order via ProjectHub service
      // You'll need to make this method public in ProjecthubService
      await this.projecthubService.activateOrderFromWebhook(payment, userId);

      this.logger.log(`✅ Project Hub order ${orderId} activated via webhook`);

    } catch (error) {
      this.logger.error(`Failed to process Project Hub payment: ${error.message}`, error.stack);
      throw error;
    }
  }
}
