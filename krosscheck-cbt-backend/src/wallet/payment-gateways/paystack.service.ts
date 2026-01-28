import { BadGatewayException, BadRequestException, GatewayTimeoutException, Injectable, ServiceUnavailableException, Logger } from '@nestjs/common';
import axios, { AxiosError } from 'axios';

@Injectable()
export class PaystackService {
  private readonly logger = new Logger(PaystackService.name);
  private readonly secret = process.env.PAYSTACK_SECRET_KEY;
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000; // 1 second

  /**
   * Helper function to retry API calls
   */
  private async retryWithBackoff<T>(
    fn: () => Promise<T>,
    retries: number = this.maxRetries,
    delay: number = this.retryDelay,
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (retries <= 0) {
        throw error;
      }

      // Only retry on network errors or timeouts
      if (axios.isAxiosError(error)) {
        const shouldRetry = 
          error.code === 'ETIMEDOUT' || 
          error.code === 'ECONNRESET' || 
          error.code === 'ECONNREFUSED' ||
          error.code === 'ENOTFOUND' ||
          (error.response?.status && error.response.status >= 500);

        if (shouldRetry) {
          this.logger.warn(`Retrying request. ${retries} attempts remaining. Error: ${error.message}`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return this.retryWithBackoff(fn, retries - 1, delay * 2); // Exponential backoff
        }
      }

      throw error;
    }
  }

  async initializeTransaction(payload: any) {
    try {
      return await this.retryWithBackoff(async () => {
        const response = await axios.post(
          'https://api.paystack.co/transaction/initialize',
          payload,
          {
            headers: {
              Authorization: `Bearer ${this.secret}`,
              'Content-Type': 'application/json',
            },
            timeout: 30000, // 30 seconds
          },
        );

        return response.data;
      });
    } catch (error) {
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

  /**
   * Verify a transaction by reference
   * Used for reconciliation to check if payment was successful on Paystack
   * Now with retry logic and better timeout handling
   */
  async verifyTransaction(reference: string) {
    try {
      return await this.retryWithBackoff(async () => {
        this.logger.log(`Verifying transaction: ${reference}`);
        
        const response = await axios.get(
          `https://api.paystack.co/transaction/verify/${reference}`,
          {
            headers: {
              Authorization: `Bearer ${this.secret}`,
              'Content-Type': 'application/json',
            },
            timeout: 30000, // 30 seconds timeout
          },
        );

        this.logger.log(`✅ Verification successful for ${reference}: ${response.data.data?.status}`);
        return response.data;
      });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Log the error for debugging
        this.logger.error(`Error verifying ${reference}: ${error.message}`, error.code);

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
            this.logger.warn(`Transaction ${reference} not found on Paystack`);
            return null;
          }

          throw new BadRequestException(
            error.response.data?.message || 'Payment verification failed',
          );
        }
      }

      this.logger.error(`Unexpected error verifying ${reference}:`, error);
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
      return await this.retryWithBackoff(async () => {
        const queryParams = new URLSearchParams();

        if (params.from) queryParams.append('from', params.from);
        if (params.to) queryParams.append('to', params.to);
        if (params.status) queryParams.append('status', params.status);
        if (params.perPage) queryParams.append('perPage', params.perPage.toString());
        if (params.page) queryParams.append('page', params.page.toString());

        this.logger.log(`Listing transactions - page ${params.page || 1}`);

        const response = await axios.get(
          `https://api.paystack.co/transaction?${queryParams.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${this.secret}`,
              'Content-Type': 'application/json',
            },
            timeout: 30000, // 30 seconds
          },
        );

        return response.data;
      });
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