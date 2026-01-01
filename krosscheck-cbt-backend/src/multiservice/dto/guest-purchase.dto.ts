// src/services/dto/guest-purchase.dto.ts
import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsBoolean, IsNotEmpty } from 'class-validator'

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
  candidateName?: string // ✅ Add this

  @IsOptional()
  @IsString()
  profileId?: string // Required for JAMB (validated in service)

  @IsOptional()
  @IsBoolean()
  payWithWallet?: boolean // Will default to false for guests
}