// src/wallet/webhook/wallet-webhook.controller.ts
import {
    Controller,
    Post,
    Req,
    Headers,
    UnauthorizedException,
    Logger,
    HttpCode,
} from '@nestjs/common';
import { WalletService } from '../wallet.service';
import { ServicesService } from '../../multiservice/services.service';
import { PrismaService } from '../../prisma/prisma.service';
import { TransactionCategory } from '@prisma/client';
import * as crypto from 'crypto';
import { Request } from 'express';

@Controller('wallet/webhook')
export class WalletWebhookController {
    private readonly logger = new Logger(WalletWebhookController.name);

    constructor(
        private readonly walletService: WalletService,
        private readonly servicesService: ServicesService,
        private readonly prisma: PrismaService,
    ) { }

    @Post('paystack')
    @HttpCode(200)
    async webhook(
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

        // RAW BODY
        const rawBody = req.body as Buffer;

        if (!Buffer.isBuffer(rawBody)) {
            this.logger.error('Raw body is not a buffer');
            throw new UnauthorizedException('Invalid payload');
        }

        // 1️⃣ VERIFY SIGNATURE
        const hash = crypto
            .createHmac('sha512', secret)
            .update(rawBody)
            .digest('hex');

        if (hash !== signature) {
            this.logger.warn('Invalid Paystack signature');
            throw new UnauthorizedException('Invalid signature');
        }

        // 2️⃣ PARSE EVENT
        const event = JSON.parse(rawBody.toString());
        const eventType = event.event;
        const data = event.data;

        this.logger.log(`📩 Paystack Event Received: ${eventType}`);

        // Only process successful charges
        if (eventType !== 'charge.success') {
            this.logger.warn(`Ignored event: ${eventType}`);
            return { message: 'Event ignored' };
        }

        // 3️⃣ DISPATCH BASED ON METADATA
        const metadata = data?.metadata || {};

        try {
            switch (metadata.type) {
                // ⭐ WALLET FUNDING
                case 'wallet_funding':
                    await this.walletService.credit({
                        userId: metadata.userId,
                        amount: data.amount / 100,
                        reference: data.reference,
                        category: TransactionCategory.WALLET_FUNDING,
                        narration: 'Wallet funding via Paystack',
                        meta: data,
                    });
                    this.logger.log('💰 Wallet funding processed');
                    break;

                // ⭐ PIN PURCHASE (Card Payment)
                case 'pin_purchase':
                    await this.servicesService.completePurchaseAfterPayment(
                        metadata,
                        data
                    );
                    this.logger.log('🔑 PIN purchase processed after payment');
                    break;

                default:
                    this.logger.warn(
                        `⚠️ Unknown metadata.type: ${metadata.type}, event ignored`,
                    );
                    break;
            }
        } catch (error) {
            this.logger.error(
                `❌ Webhook processing failed: ${error.message}`,
                error.stack
            );
            
            // Still return 200 to Paystack to avoid retries
            // Log for manual intervention
            return { message: 'Webhook received but processing failed' };
        }

        return { message: 'Webhook processed successfully' };
    }
}