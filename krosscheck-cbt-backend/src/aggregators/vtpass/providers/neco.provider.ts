
import { Injectable, BadRequestException, Logger } from '@nestjs/common'
import { VTPassService } from '../vtpass.service'
import { AggregatorProvider } from '../../interfaces/aggregator-provider.interface'

@Injectable()
export class VtpassNecoProvider implements AggregatorProvider {
    private readonly logger = new Logger(VtpassNecoProvider.name)

    constructor(private vtpass: VTPassService) { }
    purchase(params: { userId: string; service: string; variationCode: string; amount: number; phone?: string; reference: string; aggregator?: string; meta?: Record<string, any> }): Promise<{ pin: string; serial: string; profileCode?: string; aggregatorReference: string; meta?: Record<string, any> }> {
        throw new Error('Method not implemented.')
    }
    checkAvailability?(): Promise<boolean> {
        throw new Error('Method not implemented.')
    }
    getCurrentPricing?(variationCode?: string): Promise<number> {
        throw new Error('Method not implemented.')
    }
    validatePurchase?(params: any): Promise<boolean> {
        throw new Error('Method not implemented.')
    }
}
