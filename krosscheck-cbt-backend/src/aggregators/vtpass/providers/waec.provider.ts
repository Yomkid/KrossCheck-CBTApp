import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { VTPassService } from '../vtpass.service';
import { AggregatorProvider } from '../../interfaces/aggregator-provider.interface';

@Injectable()
export class VtpassWaecProvider implements AggregatorProvider {
    private readonly logger = new Logger(VtpassWaecProvider.name);

    constructor(private vtpass: VTPassService) { }

    /**
     * Purchase WAEC Result Checker PIN
     */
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
            `Purchasing ${qty}x WAEC PIN via VTPASS: ${params.variationCode}, Ref: ${params.reference}`
        );

        try {
            // ✅ If quantity > 3, make multiple requests
            if (qty > 3) {
                this.logger.log(`⚠️ Quantity ${qty} exceeds VTPASS limit. Making multiple requests...`);

                const allCards: Array<{ Pin: string; Serial: string }> = [];
                const requestsNeeded = Math.ceil(qty / 3);

                for (let i = 0; i < requestsNeeded; i++) {
                    const batchQty = Math.min(3, qty - (i * 3));
                    const batchRef = `${params.reference}-BATCH${i + 1}`;

                    this.logger.log(`Making request ${i + 1}/${requestsNeeded} for ${batchQty} PINs`);

                    const result = await this.vtpass.vendWaecPin({
                        variationCode: params.variationCode,
                        amount: params.amount,
                        phone: params.phone || '',
                        requestId: batchRef,
                        quantity: batchQty,
                    });

                    if (result.cards && result.cards.length > 0) {
                        allCards.push(...result.cards);
                    }

                    // ✅ Small delay between requests (500ms)
                    if (i < requestsNeeded - 1) {
                        await new Promise(resolve => setTimeout(resolve, 15000));
                    }
                }

                this.logger.log(`✅ Collected ${allCards.length} total PINs from ${requestsNeeded} requests`);

                return {
                    pin: allCards[0]?.Pin || '',
                    serial: allCards[0]?.Serial || '',
                    cards: allCards,
                    aggregatorReference: params.reference,
                };
            }

            // ✅ Single request for quantity <= 3
            const result = await this.vtpass.vendWaecPin({
                variationCode: params.variationCode,
                amount: params.amount,
                phone: params.phone || '',
                requestId: params.reference,
                quantity: qty,
            });

            this.logger.log(`WAEC PIN purchase successful: ${params.reference}`);

            return {
                pin: result.Pin || result.purchased_code || '',
                serial: result.Serial || result.serialNumber || '',
                cards: result.cards || [],
                aggregatorReference: result.transactionId || params.reference,
            };
        } catch (error: any) {
            this.logger.error(
                `Failed to purchase WAEC PIN via VTPASS: ${error.message}`,
                error.stack
            );


            // ✅ Handle network errors with user-friendly messages
            if (error.code === 'EAI_AGAIN' || error.code === 'ENOTFOUND') {
                throw new BadRequestException({
                    statusCode: 503,
                    message: 'PIN service temporarily unavailable',
                    details: 'Unable to connect to the PIN provider. Please check your internet connection and try again in a moment.',
                    errorCode: 'NETWORK_ERROR',
                    retryable: true,
                });
            }

            if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
                throw new BadRequestException({
                    statusCode: 504,
                    message: 'PIN service not responding',
                    details: 'The PIN provider is taking too long to respond. Please try again.',
                    errorCode: 'TIMEOUT_ERROR',
                    retryable: true,
                });
            }

            // ✅ Pass through VTPASS errors with context
            throw new BadRequestException({
                statusCode: 400,
                message: 'WAEC PIN purchase failed',
                details: error.message || 'Unable to complete PIN purchase. Please try again or contact support.',
                errorCode: 'VTPASS_ERROR',
                retryable: error.message?.includes('TRANSACTION FAILED'),
            });
        }
    }
    // async purchase(params: {
    //     userId: string;
    //     service: string;
    //     variationCode: string;
    //     amount: number;
    //     phone?: string;
    //     reference: string;
    //     profileId?: string;
    //     quantity?: number;
    // }) {
    //     if (!params.phone) {
    //         throw new BadRequestException('Phone number is required for WAEC PIN purchase');
    //     }

    //     if (!params.amount || params.amount <= 0) {
    //         throw new BadRequestException('Valid amount is required');
    //     }

    //     const qty = params.quantity || 1;

    //     this.logger.log(
    //         `Purchasing ${qty}x WAEC PIN via VTPASS: ${params.variationCode}, Ref: ${params.reference}`
    //     );

    //     try {
    //         const result = await this.vtpass.vendWaecPin({
    //             variationCode: params.variationCode,
    //             amount: params.amount,
    //             phone: params.phone,
    //             requestId: params.reference,
    //             quantity: qty,
    //         });

    //         this.logger.log(`WAEC PIN purchase successful: ${params.reference}`);

    //         // ✅ Return full result with cards
    //         return {
    //             pin: result.Pin || result.purchased_code || '',
    //             serial: result.Serial || result.serialNumber || '',
    //             cards: result.cards || [], // ✅ Add cards to return type
    //             aggregatorReference: result.transactionId || params.reference,
    //         };
    //     } catch (error: any) {
    //         this.logger.error(
    //             `Failed to purchase WAEC PIN via VTPASS: ${error.message}`,
    //             error.stack
    //         );


    //         // ✅ Handle network errors with user-friendly messages
    //         if (error.code === 'EAI_AGAIN' || error.code === 'ENOTFOUND') {
    //             throw new BadRequestException({
    //                 statusCode: 503,
    //                 message: 'PIN service temporarily unavailable',
    //                 details: 'Unable to connect to the PIN provider. Please check your internet connection and try again in a moment.',
    //                 errorCode: 'NETWORK_ERROR',
    //                 retryable: true,
    //             });
    //         }

    //         if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
    //             throw new BadRequestException({
    //                 statusCode: 504,
    //                 message: 'PIN service not responding',
    //                 details: 'The PIN provider is taking too long to respond. Please try again.',
    //                 errorCode: 'TIMEOUT_ERROR',
    //                 retryable: true,
    //             });
    //         }

    //         // ✅ Pass through VTPASS errors with context
    //         throw new BadRequestException({
    //             statusCode: 400,
    //             message: 'WAEC PIN purchase failed',
    //             details: error.message || 'Unable to complete PIN purchase. Please try again or contact support.',
    //             errorCode: 'VTPASS_ERROR',
    //             retryable: error.message?.includes('TRANSACTION FAILED'),
    //         });
    //     }
    // }

    async checkAvailability(): Promise<boolean> {
        try {
            const status = await this.vtpass.checkServiceStatus('waec');
            return status === 'available';
        } catch {
            return false;
        }
    }
}