// src/multiservice/dto/verify-profile.dto.ts
import { IsString, IsNotEmpty } from 'class-validator'

export class VerifyProfileDto {
  @IsString()
  @IsNotEmpty()
  service: string // 'JAMB'

  @IsString()
  @IsNotEmpty()
  profileId: string // Profile code to verify
}