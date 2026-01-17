import { Injectable, BadRequestException, Logger } from '@nestjs/common'
import { VTPassService } from '../vtpass.service'
import { AggregatorProvider } from '../../interfaces/aggregator-provider.interface'

@Injectable()
export class VtpassJambProvider implements AggregatorProvider {
  private readonly logger = new Logger(VtpassJambProvider.name)

  constructor(private vtpass: VTPassService) { }


  async purchase(params: {
    userId: string
    service: string
    variationCode: string
    amount: number
    phone?: string
    reference: string
    profileId?: string // ✅ Add this
    quantity?: number // ✅ Add this
  }) {

    // ✅ JAMB doesn't support quantity > 1
    if (params.quantity && params.quantity > 1) {
      throw new BadRequestException('JAMB PIN only supports quantity of 1');
    }
    // Validate required fields
    if (!params.phone) {
      throw new BadRequestException('Phone number is required for JAMB PIN purchase')
    }

    if (!params.profileId) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'JAMB Profile ID is required',
        details: 'Please provide your JAMB Profile Code. You can get this from jamb.gov.ng',
      })
    }

    if (!params.amount || params.amount <= 0) {
      throw new BadRequestException('Valid amount is required')
    }

    try {
      this.logger.log(
        `Purchasing JAMB PIN via VTPASS: ${params.variationCode}, Profile: ${params.profileId}, Ref: ${params.reference}`
      )

      const response = await this.vtpass.vendJambPin({
        phone: params.phone,
        variationCode: params.variationCode,
        amount: params.amount,
        reference: params.reference,
        profileId: params.profileId,
      })

      this.logger.log(`JAMB PIN purchase successful: ${params.reference}`)

      return {
        pin: response.pin,
        serial: response.serial,
        profileCode: response.profileCode,
        aggregatorReference: response.aggregatorReference || params.reference,
      }
    } catch (error) {
      this.logger.error(
        `Failed to purchase JAMB PIN via VTPASS: ${error.message}`,
        error.stack
      )
      // ✅ Handle network errors with user-friendly messages
      if (error.code === 'EAI_AGAIN' || error.code === 'ENOTFOUND') {
        throw new BadRequestException({
          statusCode: 503,
          message: 'PIN service temporarily unavailable',
          details: 'Unable to connect to the PIN provider. Please check your internet connection and try again in a moment.',
          errorCode: 'NETWORK_ERROR',
          retryable: true,
        })
      }

      if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
        throw new BadRequestException({
          statusCode: 504,
          message: 'PIN service not responding',
          details: 'The PIN provider is taking too long to respond. Please try again.',
          errorCode: 'TIMEOUT_ERROR',
          retryable: true,
        })
      }

      // ✅ Pass through VTPASS errors with context
      throw new BadRequestException({
        statusCode: 400,
        message: 'PIN purchase failed',
        details: error.message || 'Unable to complete PIN purchase. Please try again or contact support.',
        errorCode: 'VTPASS_ERROR',
        retryable: error.message?.includes('TRANSACTION FAILED'),
      })
    }
  }

  async checkAvailability(): Promise<boolean> {
    try {
      const status = await this.vtpass.checkServiceStatus('jamb')
      return status === 'available'
    } catch {
      return false
    }
  }

  async verifyProfile(params: {
    billersCode: string;
    serviceID: string;
    variationType: string;
  }): Promise<{
    name: string;
    phone?: string;
    email?: string;
    valid: boolean;
  }> {
    // Delegate to the VTPassService
    return this.vtpass.verifyJambProfile({
      billersCode: params.billersCode,
      serviceID: params.serviceID,
      type: params.variationType || 'utme', // ✅ Pass type
    });
  }
}