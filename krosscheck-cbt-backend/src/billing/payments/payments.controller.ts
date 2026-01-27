import {
  Controller,
  Post,
  Body,
  Headers,
  Req,
  Get,
  Param,
  Logger,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PrismaService } from '../../prisma/prisma.service';
import * as crypto from 'crypto';

@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * 🟢 Initialize payment
   */
  @Post('initialize')
  async initialize(@Body() body: { invoiceId: string; userId: string; email: string }) {
    return this.paymentsService.initializePayment(body.invoiceId, body.userId, body.email);
  }

  /**
   * 🟢 Manually verify payment (from frontend redirect)
   */
  @Post('verify')
  async verify(@Body() body: { reference: string }) {
    return this.paymentsService.verifyPayment(body.reference);
  }


   @Get('history')
  async getPaymentHistory(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.orgId;
    
    return this.paymentsService.getPaymentHistory(userId, orgId);
  }

  @Get(':id')
  async getPayment(@Param('id') id: string, @Req() req: any) {
    const userId = req.user.id;
    const orgId = req.user.orgId;
    
    return this.paymentsService.getPaymentById(id, userId, orgId);
  }

  /**
   * ⚡ Paystack Webhook
   */
  // @Post('webhook')
  // async webhook(
  //   @Req() req: any,
  //   @Headers('x-paystack-signature') signature: string,
  // ) {
  //   const secret = process.env.PAYSTACK_SECRET_KEY;
  //   if (!secret) {
  //     this.logger.error('PAYSTACK_SECRET_KEY is not defined in environment variables');
  //     return { message: 'Server configuration error: missing Paystack secret key' };
  //   }
  //   const hash = crypto.createHmac('sha512', secret).update(req.body).digest('hex');

  //   if (hash !== signature) {
  //     this.logger.warn('⚠️ Invalid Paystack signature');
  //     return { message: 'Invalid signature, ignored' };
  //   }

  //   const event = JSON.parse(req.body.toString());
  //   await this.paymentsService.handleWebhookEvent(event);

  //   return { message: 'Webhook processed successfully' };
  // }

  /**
   * 🧩 Debug endpoint
   */
  @Get('debug/:reference')
  async debug(@Param('reference') reference: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
      include: { invoice: { include: { subscription: true } } },
    });

    const invoice = payment
      ? await this.prisma.invoice.findUnique({
          where: { id: payment.invoiceId },
          include: { subscription: true, payment: true },
        })
      : null;

    return {
      reference,
      paymentExists: !!payment,
      payment,
      invoice,
    };
  }
}
