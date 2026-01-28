// dto/admin-wallet.dto.ts
import { IsString, IsNumber, IsOptional, IsEnum, IsBoolean, Min, MinLength } from 'class-validator';
import { TransactionCategory } from '@prisma/client';

export class ManualCreditDto {
  @IsNumber()
  @Min(1, { message: 'Amount must be greater than 0' })
  amount: number;

  @IsString()
  @MinLength(10, { message: 'Reason must be at least 10 characters' })
  reason: string;

  @IsEnum(TransactionCategory)
  @IsOptional()
  category?: TransactionCategory;

  @IsBoolean()
  @IsOptional()
  sendNotification?: boolean;
}

export class ManualDebitDto {
  @IsNumber()
  @Min(1, { message: 'Amount must be greater than 0' })
  amount: number;

  @IsString()
  @MinLength(10, { message: 'Reason must be at least 10 characters' })
  reason: string;

  @IsEnum(TransactionCategory)
  @IsOptional()
  category?: TransactionCategory;

  @IsBoolean()
  @IsOptional()
  sendNotification?: boolean;
}

export class LockWalletDto {
  @IsString()
  @MinLength(10, { message: 'Reason must be at least 10 characters' })
  reason: string;
}

export class ReverseTransactionDto {
  @IsString()
  @MinLength(10, { message: 'Reason must be at least 10 characters' })
  reason: string;
}

export class UpdateWalletLimitsDto {
  @IsNumber()
  @IsOptional()
  @Min(0)
  maxBalance?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  maxTransaction?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  dailyLimit?: number;
}