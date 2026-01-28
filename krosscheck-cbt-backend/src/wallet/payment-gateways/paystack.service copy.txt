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


  /**
   * Verify a transaction by reference
   * Used for reconciliation to check if payment was successful on Paystack
   */
  async verifyTransaction(reference: string) {
    try {
      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${this.secret}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNRESET' || error.code === 'ECONNREFUSED') {
          throw new ServiceUnavailableException(
            'Payment verification service is temporarily unavailable.',
          );
        }

        if (error.code === 'ETIMEDOUT') {
          throw new GatewayTimeoutException(
            'Payment verification service timeout.',
          );
        }

        if (error.response) {
          // If transaction not found, return null instead of throwing
          if (error.response.status === 404) {
            return null;
          }

          throw new BadRequestException(
            error.response.data?.message || 'Payment verification failed',
          );
        }
      }

      throw new BadGatewayException(
        'Unable to verify payment. Please try again later.',
      );
    }
  }

  /**
   * List transactions with filters
   * Used for bulk reconciliation
   */
  async listTransactions(params: {
    from?: string;
    to?: string;
    status?: string;
    perPage?: number;
    page?: number;
  }) {
    try {
      const queryParams = new URLSearchParams();

      if (params.from) queryParams.append('from', params.from);
      if (params.to) queryParams.append('to', params.to);
      if (params.status) queryParams.append('status', params.status);
      if (params.perPage) queryParams.append('perPage', params.perPage.toString());
      if (params.page) queryParams.append('page', params.page.toString());

      const response = await axios.get(
        `https://api.paystack.co/transaction?${queryParams.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${this.secret}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNRESET' || error.code === 'ECONNREFUSED') {
          throw new ServiceUnavailableException(
            'Payment listing service is temporarily unavailable.',
          );
        }

        if (error.code === 'ETIMEDOUT') {
          throw new GatewayTimeoutException(
            'Payment listing service timeout.',
          );
        }

        if (error.response) {
          throw new BadRequestException(
            error.response.data?.message || 'Failed to list transactions',
          );
        }
      }

      throw new BadGatewayException(
        'Unable to list transactions. Please try again later.',
      );
    }
  }

  /**
   * Verify webhook signature
   * Ensures webhook is genuinely from Paystack
   */
  verifyWebhookSignature(signature: string, body: string): boolean {
    const crypto = require('crypto');
    const hash = crypto
      .createHmac('sha512', this.secret)
      .update(body)
      .digest('hex');

    return hash === signature;
  }
}
