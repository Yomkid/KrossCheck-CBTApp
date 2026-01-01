// src/services/dto/purchase-service.dto.ts
import { IsString, IsOptional, IsBoolean, IsPhoneNumber, IsNotEmpty, IsEmail } from 'class-validator'

export class PurchaseServiceDto {
  @IsString()
  service: string // JAMB, WAEC, NECO

  @IsString()
  variationCode: string // utme-mock, etc.

  @IsOptional()
  @IsEmail()
  email?: string // ✅ Optional (for receipts/notifications)

  // @IsPhoneNumber('NG')
  // phone: string // ✅ Required
  @IsNotEmpty({ message: 'Phone number is required' })
  @IsString()
  phone: string // ✅ Accept any string, validate in service

  @IsOptional()
  @IsString()
  candidateName?: string // ✅ Add this

  @IsOptional()
  @IsString()
  profileId?: string // Required for JAMB (validated in service)

  @IsBoolean()
  payWithWallet: boolean // ✅ Required - must specify payment method

  @IsOptional()
  @IsString()
  customerPhone?: string // For agent purchases
}