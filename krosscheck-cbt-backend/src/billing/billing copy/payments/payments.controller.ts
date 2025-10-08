// src/billing/payments/payments.controller.ts
import {
  Controller,
  Post,
  Body,
  Req,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import * as crypto from 'crypto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('initialize')
  async initialize(@Body() body: { invoiceId: string; email: string }) {
    const callbackUrl = `${process.env.FRONTEND_URL}/billing/verify`;
    return this.paymentsService.initializePayment(body.invoiceId, body.email, callbackUrl);
  }

  @Post('webhook')
  async handleWebhook(@Req() req, @Headers('x-paystack-signature') signature: string) {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      throw new BadRequestException('Paystack secret key is not configured');
    }
    const hash = crypto
      .createHmac('sha512', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (hash !== signature) throw new BadRequestException('Invalid signature');

    const event = req.body;
    if (event.event === 'charge.success') {
      await this.paymentsService.handleWebhook(event.data);
    }

    return { received: true };
  }
}
