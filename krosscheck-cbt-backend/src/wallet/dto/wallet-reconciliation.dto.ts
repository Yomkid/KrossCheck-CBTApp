// dto/wallet-reconciliation.dto.ts
import { IsString, IsOptional, IsDateString } from 'class-validator';

export class ReconcileWalletDto {
  @IsString()
  @IsOptional()
  reference?: string; // Specific transaction reference to reconcile

  @IsDateString()
  @IsOptional()
  fromDate?: string; // Start date for bulk reconciliation

  @IsDateString()
  @IsOptional()
  toDate?: string; // End date for bulk reconciliation
}

export class VerifyPaymentDto {
  @IsString()
  reference: string; // Paystack transaction reference
}