// src/aggregators/vtpass/providers/waec-registration.provider.ts

import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { AggregatorProvider } from '../../interfaces/aggregator-provider.interface';
import { VTPassService } from '../vtpass.service';

@Injectable()
export class VtpassWaecRegistrationProvider implements AggregatorProvider {
    private readonly logger = new Logger(VtpassWaecRegistrationProvider.name);

    constructor(private readonly vtpass: VTPassService) { }

    async purchase(params: {
        userId: string;
        service: string;
        variationCode: string;
        amount: number;
        phone?: string;
        reference: string;
        profileId?: string;
        quantity?: number;
    }) {
        const qty = params.quantity || 1;

        this.logger.log(
            `Purchasing ${qty}x WAEC Registration via VTPASS: ${params.variationCode}, Ref: ${params.reference}`
        );

        try {
            // For multiple batches
            if (qty > 3) {
                this.logger.log(`⚠️ Quantity ${qty} exceeds VTPASS limit. Making multiple requests...`);

                const allTokens: Array<{ token: string }> = [];
                const requestsNeeded = Math.ceil(qty / 3);

                for (let i = 0; i < requestsNeeded; i++) {
                    const batchQty = Math.min(3, qty - (i * 3));
                    const batchRef = `${params.reference}-BATCH${i + 1}`;

                    this.logger.log(`Making request ${i + 1}/${requestsNeeded} for ${batchQty} token(s)`);

                    const result = await this.vtpass.vendWaecRegistration({
                        variationCode: params.variationCode,
                        amount: params.amount,
                        phone: params.phone || '',
                        requestId: batchRef,
                        quantity: batchQty,
                    });

                    if (result.tokens && result.tokens.length > 0) {
                        allTokens.push(...result.tokens.map(t => ({ token: t })));
                    }

                    if (i < requestsNeeded - 1) {
                        const delaySeconds = 16;
                        this.logger.log(`⏳ Waiting ${delaySeconds}s before next batch...`);
                        await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
                    }
                }

                this.logger.log(`✅ Collected ${allTokens.length} total tokens from ${requestsNeeded} requests`);

                // ✅ FIX: Use empty string instead of undefined
                return {
                    pin: allTokens[0]?.token || '',
                    serial: '', // ✅ Empty string
                    cards: allTokens.map(t => ({ Pin: t.token, Serial: '' })),
                    aggregatorReference: params.reference || '',
                };
            }

            // Single request for quantity <= 3
            const result = await this.vtpass.vendWaecRegistration({
                variationCode: params.variationCode,
                amount: params.amount,
                phone: params.phone || '',
                requestId: params.reference,
                quantity: qty,
            });

            this.logger.log(`WAEC Registration successful: ${params.reference}`);

            const tokens = result.tokens || [];
            const cards = tokens.map(token => ({ Pin: token, Serial: '' }));

            // ✅ FIX: Use empty string instead of undefined
            return {
                pin: tokens[0] || result.purchased_code || '',
                serial: '', // ✅ Empty string
                cards: cards,
                aggregatorReference: result.transactionId || params.reference || '',
            };
        } catch (error: any) {
            this.logger.error(
                `Failed to purchase WAEC Registration via VTPASS: ${error.message}`,
                error.stack
            );

            // ✅ User-friendly error messages
            if (error.code === 'EAI_AGAIN' || error.code === 'ENOTFOUND') {
                throw new BadRequestException({
                    statusCode: 503,
                    message: 'Registration service temporarily unavailable',
                    details: 'Unable to connect to the registration provider. Please try again.',
                    errorCode: 'NETWORK_ERROR',
                    retryable: true,
                });
            }

            if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
                throw new BadRequestException({
                    statusCode: 504,
                    message: 'Registration service not responding',
                    details: 'The registration provider is taking too long. Please try again.',
                    errorCode: 'TIMEOUT_ERROR',
                    retryable: true,
                });
            }

            throw new BadRequestException({
                statusCode: 400,
                message: 'WAEC Registration failed',
                details: error.message || 'Unable to complete registration. Please contact support.',
                errorCode: 'VTPASS_ERROR',
                retryable: false,
            });
        }
    }

    // async checkAvailability(): Promise<boolean> {
    //     try {
    //         // Could implement a health check here
    //         return true;
    //     } catch {
    //         return false;
    //     }
    // }

    async checkAvailability(): Promise<boolean> {
        try {
            const status = await this.vtpass.checkServiceStatus('waec-registration')
            return status === 'available'
        } catch {
            return false
        }
    }
}