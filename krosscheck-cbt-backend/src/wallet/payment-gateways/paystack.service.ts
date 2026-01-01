import { BadGatewayException, BadRequestException, GatewayTimeoutException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class PaystackService {
  private readonly secret = process.env.PAYSTACK_SECRET_KEY;

  async initializeTransaction(payload: any) {
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      payload,
      {
        headers: {
          Authorization: `Bearer ${this.secret}`,
          'Content-Type': 'application/json',
        },
      },
    );

    return response.data;
  } catch(error) {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNRESET' || error.code === 'ECONNREFUSED') {
        throw new ServiceUnavailableException(
          'Payment service is temporarily unavailable. Please try again shortly.',
        );
      }

      if (error.code === 'ETIMEDOUT') {
        throw new GatewayTimeoutException(
          'Payment service is not responding. Please try again.',
        );
      }

      if (error.response) {
        throw new BadRequestException(
          error.response.data?.message || 'Payment initialization failed',
        );
      }
    }

    throw new BadGatewayException(
      'Unable to connect to payment service. Please try again later.',
    );
  }
}
