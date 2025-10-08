import { Controller, Post, Body, Headers, Req } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import * as crypto from 'crypto';

@Controller('payments')
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) { }

    // ✅ Initialize Payment (same as before)
    @Post('initialize')
    async initialize(@Body() body: { invoiceId: string; email: string }) {
        return this.paymentsService.initializePayment(body.invoiceId, body.email);
    }

    // ✅ Manual Verification (same as before)
    @Post('verify')
    async verify(@Body() body: { reference: string }) {
        return this.paymentsService.verifyPayment(body.reference);
    }

    // ⚡ Paystack Webhook — auto-handles success/failure
    @Post('webhook')
    async webhook(
        @Body() body: any,
        @Headers('x-paystack-signature') signature: string,
        @Req() req: any,
    ) {
        // 1️⃣ Verify signature authenticity
        const secret = process.env.PAYSTACK_SECRET_KEY;
        if (!secret) {
            throw new Error('PAYSTACK_SECRET_KEY environment variable is not set');
        }
        const hash = crypto
            .createHmac('sha512', secret)
            .update(JSON.stringify(req.body))
            .digest('hex');

        if (hash !== signature) {
            return { message: 'Invalid signature, ignored' };
        }

        // 2️⃣ Pass to service for handling
        await this.paymentsService.handleWebhookEvent(body);

        return { message: 'Webhook processed successfully' };
    }
}
