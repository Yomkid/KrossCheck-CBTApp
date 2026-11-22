import { BadGatewayException, GatewayTimeoutException, Injectable, Logger, OnModuleInit, ServiceUnavailableException } from '@nestjs/common'
import axios from 'axios'

@Injectable()
export class VTPassService implements OnModuleInit {
  private readonly logger = new Logger(VTPassService.name)
  private readonly enabled: boolean
  private readonly baseUrl = process.env.VTPASS_BASE_URL || 'https://sandbox.vtpass.com'
  private readonly username: string
  private readonly password: string
  private readonly apiKey: string
  private readonly publicKey: string

  constructor() {
    const requiredKeys = [
      'VTPASS_USERNAME',
      'VTPASS_PASSWORD',
      'VTPASS_API_KEY',
      'VTPASS_PUBLIC_KEY',
    ]

    const missingKeys = requiredKeys.filter(
      key => !process.env[key]?.trim(),
    )

    const setting = process.env.VTPASS_ENABLED?.trim().toLowerCase()

    if (setting && !['true', 'false'].includes(setting)) {
      throw new Error('VTPASS_ENABLED must be either true or false')
    }

    this.enabled =
      setting === 'true' ||
      (setting !== 'false' && missingKeys.length === 0)

    if (this.enabled && missingKeys.length > 0) {
      throw new Error(
        `VTPass is enabled but these credentials are missing: ${missingKeys.join(', ')}`,
      )
    }

    this.username = process.env.VTPASS_USERNAME || ''
    this.password = process.env.VTPASS_PASSWORD || ''
    this.apiKey = process.env.VTPASS_API_KEY || ''
    this.publicKey = process.env.VTPASS_PUBLIC_KEY || ''
  }

  private assertConfigured(): void {
    if (!this.enabled) {
      throw new ServiceUnavailableException(
        'VTPass integration is disabled or not configured in this environment.',
      )
    }
  }
  onModuleInit() {
    if (!this.enabled) {
      this.logger.warn('VTPass integration is disabled in this environment.')
      return
    }

    this.logger.log('VTPass service initialized.')
    this.logger.log(`Base URL: ${this.baseUrl}`)
  }
  async vendJambPin(params: {
    phone: string
    variationCode: string
    amount: number
    reference: string
    profileId: string // ✅ Add this
  }) {
        this.assertConfigured()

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


  // async vendWaecPin(params: {
  //   phone: string
  //   variationCode: string
  //   amount: number
  //   reference: string
  // }) {
  //   try {
  //     const requestData = {
  //       request_id: params.reference,
  //       serviceID: 'waec',
  //       amount: params.amount,
  //       phone: params.phone,
  //       variation_code: params.variationCode,
  //     }

  //     this.logger.debug(`VTPASS WAEC Request:`, JSON.stringify(requestData, null, 2))

  //     const response = await axios.post(
  //       `${this.baseUrl}/api/pay`,
  //       requestData,
  //       {
  //         auth: {
  //           username: this.username,
  //           password: this.password,
  //         },
  //         headers: {
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     )

  //     this.logger.debug(`VTPASS WAEC Response:`, JSON.stringify(response.data, null, 2))

  //     const data = response.data

  //     if (data.code === '000' || data.response_description === '000') {
  //       return {
  //         pin: data.purchased_code || data.pin,
  //         serial: data.serialNumber || data.serial,
  //         profileCode: data.profileCode || data.profile_code,
  //         transactionId: data.transactionId,
  //         aggregatorReference: data.requestId || params.reference,
  //         rawResponse: data,
  //       }
  //     } else {
  //       throw new Error(
  //         data.response_description ||
  //         data.message ||
  //         'VTPASS purchase failed'
  //       )
  //     }
  //   } catch (error) {
  //     this.logger.error(`VTPASS WAEC vend failed: ${error.message}`, error.stack)

  //     if (error.response) {
  //       this.logger.error(`VTPASS Error Response:`, error.response.data)
  //     }

  //     throw error
  //   }
  // }


  /**
   * Vend WAEC Result Checker PIN
   */
  // async vendWaecPin(params: {
  //   variationCode: string;
  //   amount: number;
  //   phone: string;
  //   requestId: string;
  //   quantity?: number;
  // }) {
  //   try {
  //     const requestBody = {
  //       request_id: params.requestId,
  //       serviceID: 'waec',
  //       variation_code: params.variationCode,
  //       amount: params.amount,
  //       phone: params.phone,
  //       quantity: params.quantity || 1,
  //     };

  //     this.logger.debug('VTPASS WAEC Request:', JSON.stringify(requestBody, null, 2));

  //     // ✅ FIX: Use full URL and auth
  //     const response = await axios.post(
  //       `${this.baseUrl}/api/pay`,
  //       requestBody,
  //       {
  //         auth: {
  //           username: this.username,
  //           password: this.password,
  //         },
  //         headers: {
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     );

  //     this.logger.debug('VTPASS WAEC Response:', JSON.stringify(response.data, null, 2));

  //     if (response.data.code !== '000') {
  //       throw new Error(response.data.response_description || 'TRANSACTION FAILED');
  //     }

  //     const transaction = response.data.content.transactions;
  //     const purchasedCode = response.data.purchased_code || transaction.purchased_code;

  //     // ✅ Parse cards array if available
  //     let serial = '';
  //     let pin = '';

  //     if (response.data.cards && response.data.cards.length > 0) {
  //       const card = response.data.cards[0];
  //       serial = card.Serial || '';
  //       pin = card.Pin || '';
  //     } else if (purchasedCode) {
  //       // ✅ Parse from purchased_code string
  //       // Format: "Serial No:WRN123456790, pin: 098765432112"
  //       const serialMatch = purchasedCode.match(/Serial No:(\w+)/i);
  //       const pinMatch = purchasedCode.match(/pin:\s*(\w+)/i);

  //       serial = serialMatch ? serialMatch[1] : '';
  //       pin = pinMatch ? pinMatch[1] : purchasedCode;
  //     }

  //     return {
  //       status: transaction.status,
  //       transactionId: transaction.transactionId,
  //       purchased_code: purchasedCode,
  //       Pin: pin,
  //       Serial: serial,
  //       serialNumber: serial,
  //     };
  //   } catch (error: any) {
  //     this.logger.error(`VTPASS WAEC vend failed: ${error.message}`, error.stack);
  //     throw error;
  //   }
  // }

  // src/aggregators/vtpass/vtpass.service.ts

  // async vendWaecPin(params: {
  //   variationCode: string;
  //   amount: number;
  //   phone: string;
  //   requestId: string;
  //   quantity?: number;
  // }): Promise<{
  //   status: any;
  //   transactionId: any;
  //   purchased_code: any;
  //   Pin: string;
  //   Serial: string;
  //   serialNumber: string;
  //   cards?: Array<{ Pin: string; Serial: string }>; // ✅ Add this
  // }> {
  //   try {
  //     const requestBody = {
  //       request_id: params.requestId,
  //       serviceID: 'waec',
  //       variation_code: params.variationCode,
  //       amount: params.amount,
  //       phone: params.phone,
  //       quantity: params.quantity || 1,
  //     };

  //     this.logger.debug('VTPASS WAEC Request:', JSON.stringify(requestBody, null, 2));

  //     const response = await axios.post(
  //       `${this.baseUrl}/api/pay`,
  //       requestBody,
  //       {
  //         auth: {
  //           username: this.username,
  //           password: this.password,
  //         },
  //         headers: {
  //           'Content-Type': 'application/json',
  //         },
  //       }
  //     );

  //     this.logger.debug('VTPASS WAEC Response:', JSON.stringify(response.data, null, 2));

  //     if (response.data.code !== '000') {
  //       throw new Error(response.data.response_description || 'TRANSACTION FAILED');
  //     }

  //     const transaction = response.data.content.transactions;
  //     const purchasedCode = response.data.purchased_code || transaction.purchased_code;

  //     // ✅ Parse cards array if available
  //     let serial = '';
  //     let pin = '';

  //     if (response.data.cards && response.data.cards.length > 0) {
  //       const card = response.data.cards[0];
  //       serial = card.Serial || '';
  //       pin = card.Pin || '';
  //     } else if (purchasedCode) {
  //       const serialMatch = purchasedCode.match(/Serial No:(\w+)/i);
  //       const pinMatch = purchasedCode.match(/pin:\s*(\w+)/i);

  //       serial = serialMatch ? serialMatch[1] : '';
  //       pin = pinMatch ? pinMatch[1] : purchasedCode;
  //     }

  //     return {
  //       status: transaction.status,
  //       transactionId: transaction.transactionId,
  //       purchased_code: purchasedCode,
  //       Pin: pin,
  //       Serial: serial,
  //       serialNumber: serial,
  //       cards: response.data.cards || [], // ✅ Return cards array
  //     };
  //   } catch (error: any) {
  //     this.logger.error(`VTPASS WAEC vend failed: ${error.message}`, error.stack);
  //     throw error;
  //   }
  // }

  // src/aggregators/vtpass/vtpass.service.ts

  async vendWaecPin(params: {
    variationCode: string;
    amount: number;
    phone: string;
    requestId: string;
    quantity?: number;
  }): Promise<{
    status: any;
    transactionId: any;
    purchased_code: any;
    Pin: string;
    Serial: string;
    serialNumber: string;
    cards?: Array<{ Pin: string; Serial: string }>;
  }> {
        this.assertConfigured()

    try {
      const requestBody = {
        request_id: params.requestId,
        serviceID: 'waec',
        variation_code: params.variationCode,
        amount: params.amount,
        phone: params.phone,
        quantity: params.quantity || 1,
      };

      this.logger.debug('VTPASS WAEC Request:', JSON.stringify(requestBody, null, 2));

      const response = await axios.post(
        `${this.baseUrl}/api/pay`,
        requestBody,
        {
          auth: {
            username: this.username,
            password: this.password,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      this.logger.debug('VTPASS WAEC Response:', JSON.stringify(response.data, null, 2));

      // ✅ Handle duplicate request ID
      if (response.data.code === '014' || response.data.response_description === 'REQUEST ID ALREADY EXIST') {
        this.logger.warn(`⚠️ VTPASS says request ID already exists: ${params.requestId}`);

        // This means the purchase already succeeded in VTPASS
        // We should query the transaction status instead
        throw new Error('DUPLICATE_REQUEST_ID');
      }

      if (response.data.code !== '000') {
        throw new Error(response.data.response_description || 'TRANSACTION FAILED');
      }

      const transaction = response.data.content.transactions;
      const purchasedCode = response.data.purchased_code || transaction.purchased_code;

      let serial = '';
      let pin = '';

      if (response.data.cards && response.data.cards.length > 0) {
        const card = response.data.cards[0];
        serial = card.Serial || '';
        pin = card.Pin || '';
      } else if (purchasedCode) {
        const serialMatch = purchasedCode.match(/Serial No:(\w+)/i);
        const pinMatch = purchasedCode.match(/pin:\s*(\w+)/i);

        serial = serialMatch ? serialMatch[1] : '';
        pin = pinMatch ? pinMatch[1] : purchasedCode;
      }

      return {
        status: transaction.status,
        transactionId: transaction.transactionId,
        purchased_code: purchasedCode,
        Pin: pin,
        Serial: serial,
        serialNumber: serial,
        cards: response.data.cards || [],
      };
    } catch (error: any) {
      this.logger.error(`VTPASS WAEC vend failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
 * Vend WAEC Registration Token
 */
  async vendWaecRegistration(params: {
    variationCode: string;
    amount: number;
    phone: string;
    requestId: string;
    quantity?: number;
  }): Promise<{
    status: any;
    transactionId: any;
    purchased_code: any;
    tokens: string[];
  }> {
        this.assertConfigured()

    try {
      const requestBody = {
        request_id: params.requestId,
        serviceID: 'waec-registration',
        variation_code: params.variationCode,
        amount: params.amount,
        phone: params.phone,
        quantity: params.quantity || 1,
      };

      this.logger.debug('VTPASS WAEC Registration Request:', JSON.stringify(requestBody, null, 2));

      const response = await axios.post(
        `${this.baseUrl}/api/pay`,
        requestBody,
        {
          auth: {
            username: this.username,
            password: this.password,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      this.logger.debug('VTPASS WAEC Registration Response:', JSON.stringify(response.data, null, 2));

      // ✅ Handle duplicate request
      if (response.data.code === '014' || response.data.response_description === 'REQUEST ID ALREADY EXIST') {
        this.logger.warn(`⚠️ VTPASS says request ID already exists: ${params.requestId}`);
        throw new Error('DUPLICATE_REQUEST_ID');
      }

      if (response.data.code !== '000') {
        throw new Error(response.data.response_description || 'TRANSACTION FAILED');
      }

      const transaction = response.data.content.transactions;
      const tokens = response.data.tokens || [];

      return {
        status: transaction.status,
        transactionId: transaction.transactionId,
        purchased_code: response.data.purchased_code,
        tokens: tokens,
      };
    } catch (error: any) {
      this.logger.error(`VTPASS WAEC Registration vend failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async vendNecoPin(params: {
    phone: string
    variationCode: string
    amount: number
    reference: string
  }) {
        this.assertConfigured()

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
        this.assertConfigured()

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
        this.assertConfigured()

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

  // Verify JAMB Profile (Check candidate details before purchase)

  async verifyJambProfile(params: {
    billersCode: string
    serviceID: string
    type?: string
  }): Promise<{
    name: string
    phone?: string
    email?: string
    valid: boolean
    error?: string  // Add this
  }> {
        this.assertConfigured()

    try {
      const requestBody = {
        billersCode: params.billersCode,
        serviceID: params.serviceID,
        type: params.type || 'utme',
      }

      const response = await axios.post(
        `${this.baseUrl}/api/merchant-verify`,
        requestBody,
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

      this.logger.debug('=== VTPASS VERIFICATION RESPONSE ===')
      this.logger.debug(`Status: ${response.status}`)
      this.logger.debug(`Data: ${JSON.stringify(response.data, null, 2)}`)
      this.logger.debug('=====================================')

      if (response.data.code === '000' && response.data.content) {
        // ✅ Check for provider errors
        if (response.data.content.error) {
          return {
            valid: false,
            name: 'Verification Failed',
            error: response.data.content.error, // Pass VTPass's error message
          }
        }

        const customerName = response.data.content.Customer_Name ||
          response.data.content.customer_name ||
          response.data.content.name

        // ✅ Only return valid: true if we have actual customer data
        if (customerName) {
          return {
            valid: true,
            name: customerName,
            phone: response.data.content.Customer_Phone || response.data.content.customer_phone,
            email: response.data.content.Customer_Email || response.data.content.customer_email,
          }
        }
      }

      return {
        valid: false,
        name: 'Invalid Profile',
        error: 'Profile not found or invalid',
      }

    } catch (error: any) {
      this.logger.error('=== VTPASS VERIFICATION ERROR ===')
      this.logger.error(`Message: ${error.message}`)
      this.logger.error(`Status: ${error.response?.status}`)
      this.logger.error(`Response: ${JSON.stringify(error.response?.data, null, 2)}`)
      this.logger.error('==================================')

      return {
        valid: false,
        name: 'Unable to verify',
        error: 'Service temporarily unavailable. Please try again.',
      }
    }
  }


  /**
 * Query transaction status from VTPASS
 */
  async queryTransactionStatus(requestId: string): Promise<any> {
        this.assertConfigured()

    try {
      this.logger.debug(`Querying VTPASS transaction status: ${requestId}`);

      const response = await axios.post(
        `${this.baseUrl}/api/requery`,
        { request_id: requestId },
        {
          auth: {
            username: this.username,
            password: this.password,
          },
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      this.logger.debug('VTPASS Requery Response:', JSON.stringify(response.data, null, 2));

      return response.data;
    } catch (error: any) {
      this.logger.error(`VTPASS requery failed: ${error.message}`);
      throw error;
    }
  }
}