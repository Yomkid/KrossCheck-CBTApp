// src/services/dto/guest-purchase.dto.ts
import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsBoolean, IsNotEmpty, IsInt, Max, Min, IsUrl } from 'class-validator'

export class GuestPurchaseDto {
  @IsString()
  service: string

  @IsString()
  variationCode: string

  // @IsPhoneNumber('NG')
  // phone: string // ✅ Required
  @IsNotEmpty({ message: 'Phone number is required' })
  @IsString()
  phone: string // ✅ Accept any string, validate in service

  @IsOptional()
  @IsEmail()
  email?: string // ✅ Optional (for receipts/notifications)

  @IsOptional()
  @IsString()
  customerName?: string // ✅ Add this

  @IsOptional()
  @IsString()
  profileId?: string // Required for JAMB (validated in service)

  @IsOptional()
  @IsBoolean()
  payWithWallet?: boolean // Will default to false for guests

  // ✅ ADD QUANTITY SUPPORT
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10) // Reasonable limit
  quantity?: number;

  // 👇 ADD THIS
  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false }) // Allows localhost for development
  callbackUrl?: string

}