import { Injectable, HttpException } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class PaystackService {
  private PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
  private BASE_URL = 'https://api.paystack.co';

  async initializePayment(data: {
    email: string;
    amount: number;
    metadata?: any;
  }) {
    try {
      const response = await axios.post(
        `${this.BASE_URL}/transaction/initialize`,
        data,
        {
          headers: {
            Authorization: `Bearer ${this.PAYSTACK_SECRET}`,
            'Content-Type': 'application/json',
          },
        },
      );
      return response.data.data; // Contains authorization_url, access_code, reference
    } catch (error) {
      throw new HttpException(error.response.data, error.response.status);
    }
  }

  async verifyPayment(reference: string) {
    try {
      const response = await axios.get(
        `${this.BASE_URL}/transaction/verify/${reference}`,
        {
          headers: { Authorization: `Bearer ${this.PAYSTACK_SECRET}` },
        },
      );
      return response.data.data;
    } catch (error) {
      throw new HttpException(error.response.data, error.response.status);
    }
  }
  
}
