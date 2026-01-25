// src/multiservice/dto/purchase-service.dto.ts

import { IsString, IsEmail, IsBoolean, IsOptional, IsInt, Min, Max, IsUrl } from 'class-validator';

export class PurchaseServiceDto {
  @IsString()
  service: string;

  @IsString()
  variationCode: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  profileId?: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsBoolean()
  payWithWallet?: boolean;

  @IsOptional()
  @IsString()
  agentId?: string;

  // ✅ ADD QUANTITY SUPPORT
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10) // Maximum 10 PINs per purchase
  quantity?: number;


  // 👇 ADD THIS
  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  callbackUrl?: string;
}