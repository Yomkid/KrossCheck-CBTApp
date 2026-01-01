import { BadGatewayException, GatewayTimeoutException, Injectable, Logger, OnModuleInit, ServiceUnavailableException } from '@nestjs/common'
import axios from 'axios'

@Injectable()
export class VTPassService implements OnModuleInit {
  private readonly logger = new Logger(VTPassService.name)
  private readonly baseUrl = process.env.VTPASS_BASE_URL || 'https://sandbox.vtpass.com'
  private readonly username: string
  private readonly password: string
  private readonly apiKey: string
  private readonly publicKey: string

  constructor() {
    // ✅ Validate required credentials on initialization
    if (!process.env.VTPASS_USERNAME) {
      throw new Error('VTPASS_USERNAME is not defined in environment variables')
    }
    if (!process.env.VTPASS_PASSWORD) {
      throw new Error('VTPASS_PASSWORD is not defined in environment variables')
    }
    if (!process.env.VTPASS_API_KEY) {
      throw new Error('VTPASS_API_KEY is not defined in environment variables')
    }
    if (!process.env.VTPASS_PUBLIC_KEY) {
      throw new Error('VTPASS_PUBLIC_KEY is not defined in environment variables')
    }

    this.username = process.env.VTPASS_USERNAME
    this.password = process.env.VTPASS_PASSWORD
    this.apiKey = process.env.VTPASS_API_KEY
    this.publicKey = process.env.VTPASS_PUBLIC_KEY
  }

  onModuleInit() {
    this.logger.log('✅ VTPASS Service initialized')
    this.logger.log(`Base URL: ${this.baseUrl}`)
    this.logger.log(`Username: ${this.username}`)
  }

  async vendJambPin(params: {
    phone: string
    variationCode: string
    amount: number
    reference: string
    profileId: string // ✅ Add this
  }) {
    try {
      const requestData = {
        request_id: params.reference,
        serviceID: 'jamb',
        variation_code: params.variationCode,
        billersCode: params.profileId, // ✅ VTPASS requires this as billersCode
        amount: params.amount,
        phone: params.phone,
      }

      this.logger.debug(`VTPASS JAMB Request:`, JSON.stringify(requestData, null, 2))

      const response = await axios.post(
        `${this.baseUrl}/api/pay`,
        requestData,
        {
          auth: {
            username: this.username,
            password: this.password,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      this.logger.debug(`VTPASS JAMB Response:`, JSON.stringify(response.data, null, 2))

      const data = response.data

      if (data.code === '000') {
        return {
          pin: data.purchased_code || data.Pin,
          serial: data.content?.transactions?.transactionId,
          profileCode: params.profileId,
          transactionId: data.content?.transactions?.transactionId,
          aggregatorReference: data.requestId || params.reference,
          rawResponse: data,
        }
      } else {
        throw new Error(
          data.response_description ||
          'VTPASS purchase failed'
        )
      }
    } catch (error) {
      this.logger.error(`VTPASS JAMB vend failed: ${error.message}`, error.stack)

      if (error.response) {
        this.logger.error(`VTPASS Error Response:`, error.response.data)
      }

      throw error
    }
  }

  async vendWaecPin(params: {
    phone: string
    variationCode: string
    amount: number
    reference: string
  }) {
    try {
      const requestData = {
        request_id: params.reference,
        serviceID: 'waec',
        amount: params.amount,
        phone: params.phone,
        variation_code: params.variationCode,
      }

      this.logger.debug(`VTPASS WAEC Request:`, JSON.stringify(requestData, null, 2))

      const response = await axios.post(
        `${this.baseUrl}/api/pay`,
        requestData,
        {
          auth: {
            username: this.username,
            password: this.password,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      this.logger.debug(`VTPASS WAEC Response:`, JSON.stringify(response.data, null, 2))

      const data = response.data

      if (data.code === '000' || data.response_description === '000') {
        return {
          pin: data.purchased_code || data.pin,
          serial: data.serialNumber || data.serial,
          profileCode: data.profileCode || data.profile_code,
          transactionId: data.transactionId,
          aggregatorReference: data.requestId || params.reference,
          rawResponse: data,
        }
      } else {
        throw new Error(
          data.response_description ||
          data.message ||
          'VTPASS purchase failed'
        )
      }
    } catch (error) {
      this.logger.error(`VTPASS WAEC vend failed: ${error.message}`, error.stack)

      if (error.response) {
        this.logger.error(`VTPASS Error Response:`, error.response.data)
      }

      throw error
    }
  }

  async vendNecoPin(params: {
    phone: string
    variationCode: string
    amount: number
    reference: string
  }) {
    try {
      const requestData = {
        request_id: params.reference,
        serviceID: 'neco',
        amount: params.amount,
        phone: params.phone,
        variation_code: params.variationCode,
      }

      this.logger.debug(`VTPASS NECO Request:`, JSON.stringify(requestData, null, 2))

      const response = await axios.post(
        `${this.baseUrl}/api/pay`,
        requestData,
        {
          auth: {
            username: this.username,
            password: this.password,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      this.logger.debug(`VTPASS NECO Response:`, JSON.stringify(response.data, null, 2))

      const data = response.data

      if (data.code === '000' || data.response_description === '000') {
        return {
          pin: data.purchased_code || data.pin,
          serial: data.serialNumber || data.serial,
          profileCode: data.profileCode || data.profile_code,
          transactionId: data.transactionId,
          aggregatorReference: data.requestId || params.reference,
          rawResponse: data,
        }
      } else {
        throw new Error(
          data.response_description ||
          data.message ||
          'VTPASS purchase failed'
        )
      }
    } catch (error) {
      this.logger.error(`VTPASS NECO vend failed: ${error.message}`, error.stack)

      if (error.response) {
        this.logger.error(`VTPASS Error Response:`, error.response.data)
      }

      throw error
    }
  }

  async checkServiceStatus(serviceId: string): Promise<'available' | 'unavailable'> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/api/service-availability`,
        {
          params: { serviceID: serviceId },
          headers: {
            'api-key': this.apiKey,
            'public-key': this.publicKey,
          },
        }
      )

      return response.data?.content?.Status === 'available' ? 'available' : 'unavailable'
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNRESET') {
          throw new ServiceUnavailableException({
            message: 'PIN vending service unavailable',
            details: 'We\'re having trouble connecting to our PIN provider. Please try again in a moment.',
            errorCode: 'VTPASS_UNAVAILABLE',
          });
        }

        if (error.code === 'ETIMEDOUT') {
          throw new GatewayTimeoutException({
            message: 'PIN purchase timed out',
            details: 'The PIN provider is taking too long to respond. Please try again.',
            errorCode: 'VTPASS_TIMEOUT',
          });
        }

        if (error.response) {
          throw new BadGatewayException({
            message: 'PIN purchase failed',
            details: error.response.data?.message || 'Unable to complete PIN purchase at this time.',
            errorCode: 'VTPASS_ERROR',
          });
        }
      }

      throw new BadGatewayException({
        message: 'Unable to connect to PIN service',
        details: 'Please check your internet connection and try again.',
        errorCode: 'VTPASS_CONNECTION_ERROR',
      });
    }
  }

  async getServicePricing(serviceId: string, variationCode?: string) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/api/service-variations`,
        {
          params: { serviceID: serviceId },
          headers: {
            'api-key': this.apiKey,
            'public-key': this.publicKey,
          },
        }
      )

      const variations = response.data?.content?.variations ||
        response.data?.content?.varations ||
        []

      if (variationCode) {
        const variation = variations.find((v: any) => v.variation_code === variationCode)
        return variation || null
      }

      return variations
    } catch (error) {
      this.logger.error(`Failed to get VTPASS pricing: ${error.message}`)
      throw error
    }
  }



  // src/aggregators/vtpass/vtpass.service.ts

  /**
   * Verify JAMB Profile (Check candidate details before purchase)
   */
  async verifyJambProfile(params: {
    billersCode: string // Profile ID
    serviceID: string    // 'jamb'
  }): Promise<{
    name: string
    phone?: string
    email?: string
    valid: boolean
  }> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/pay/merchant-verify`,
        {
          billersCode: params.billersCode,
          serviceID: params.serviceID,
        }
      )

      this.logger.debug('VTPASS Profile Verification Response:', response.data)

      if (response.data.code === '000' && response.data.content) {
        const customer = response.data.content.Customer_Name ||
          response.data.content.customer_name ||
          response.data.content.name

        return {
          valid: true,
          name: customer || 'N/A',
          phone: response.data.content.Customer_Phone || response.data.content.customer_phone,
          email: response.data.content.Customer_Email || response.data.content.customer_email,
        }
      }

      return {
        valid: false,
        name: 'Invalid Profile',
      }

    } catch (error: any) {
      this.logger.error(`VTPASS profile verification failed: ${error.message}`)

      // If verification endpoint fails, don't block purchase
      // Just return invalid flag
      return {
        valid: false,
        name: 'Unable to verify',
      }
    }
  }
}