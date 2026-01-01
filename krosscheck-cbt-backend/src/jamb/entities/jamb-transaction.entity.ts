export class JambTransaction {
  id: string; // UUID
  userId?: string;

  profileCode: string;
  variationCode: string;

  amountVtpass: number;
  serviceFee: number;
  gatewayFee: number;
  totalAmount: number;

  paymentReference: string;
  vtpassRequestId: string;
  vtpassReference?: string;

  status: 'PENDING' | 'PAID' | 'VENDED' | 'FAILED';

  pin?: string;
  serial?: string;

  rawVtpassResponse?: any;

  createdAt: Date;
  updatedAt: Date;
}
