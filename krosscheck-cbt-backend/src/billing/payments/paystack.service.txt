// src/billing/payments/paystack.service.ts
import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class PaystackService {
  private readonly secret = process.env.PAYSTACK_SECRET_KEY;

  async initializePayment(email: string, amount: number, reference: string, callbackUrl: string) {
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email,
        amount, // in kobo
        reference,
        callback_url: callbackUrl,
      },
      {
        headers: {
          Authorization: `Bearer ${this.secret}`,
          'Content-Type': 'application/json',
        },
      },
    );

    return response.data.data;
  }

  async verifyPayment(reference: string) {
    const response = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${this.secret}` },
    });
    return response.data.data;
  }
}
