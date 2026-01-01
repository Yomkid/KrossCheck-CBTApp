import { Injectable } from '@nestjs/common';
import { VtpassService } from './vtpass.service';
import { v4 as uuid } from 'uuid';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class JambService {
  constructor(
    private readonly vtpass: VtpassService,
    private readonly prisma: PrismaService,
  ) {}

  // -----------------------------
  // DATABASE METHODS (FIXED)
  // -----------------------------
  async saveTransaction(data: any) {
  return this.prisma.jambTransaction.create({ data });
}

async findTransaction(id: string) {
  return this.prisma.jambTransaction.findUnique({
    where: { id },
  });
}

async updateTransaction(id: string, update: any) {
  return this.prisma.jambTransaction.update({
    where: { id },
    data: update,
  });
}


  // -----------------------------
  // INITIATE PURCHASE
  // -----------------------------
  async initiatePurchase(dto: any, user: any) {
    // 1. Verify profile code
    const verify = await this.vtpass.verifyProfileCode(dto.profileCode);

    if (verify.code !== '000') {
      throw new Error('Invalid profile code');
    }

    // 2. Get VTpass price
    const variations = await this.vtpass.getVariations();
    const variation = variations.content.varations.find(
      (v) => v.variation_code === dto.variationCode,
    );

    if (!variation) {
      throw new Error('Invalid variation code');
    }

    const vtpassPrice = Number(variation.variation_amount);

    // 3. Add your fees
    const serviceFee = 500;
    const gatewayFee = 150;
    const totalAmount = vtpassPrice + serviceFee + gatewayFee;

    // 4. Create transaction
    const requestId = uuid();

    await this.saveTransaction({
      id: requestId,
      userId: user?.id,
      profileCode: dto.profileCode,
      variationCode: dto.variationCode,
      amountVtpass: vtpassPrice,
      serviceFee,
      gatewayFee,
      totalAmount,
      status: 'PENDING',
    });

    // 5. Return payment initialization data
    return {
      amount: totalAmount,
      reference: requestId,
      email: user.email,
      message: 'Proceed to payment',
    };
  }

  // -----------------------------
  // HANDLE PAYMENT WEBHOOK
  // -----------------------------
  async handlePaymentWebhook(data: any) {
    const reference = data.data.reference;

    const transaction = await this.findTransaction(reference);
    if (!transaction) return;

    if (data.data.status === 'success') {
      // Mark as PAID
      await this.updateTransaction(reference, { status: 'PAID' });

      // Call VTpass
      const vtpassRes = await this.vtpass.purchasePin(
        reference,
        transaction.profileCode,
        transaction.variationCode,
        transaction.amountVtpass,
        data.data.customer.phone,
      );

      if (vtpassRes.code === '000') {
        await this.updateTransaction(reference, {
          status: 'VENDED',
          pin: vtpassRes.pin,
          serial: vtpassRes.serial,
          rawVtpassResponse: vtpassRes,
        });
      } else {
        await this.updateTransaction(reference, {
          status: 'FAILED',
          rawVtpassResponse: vtpassRes,
        });
      }
    }
  }
}
