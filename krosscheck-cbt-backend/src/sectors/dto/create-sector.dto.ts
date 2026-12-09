import { IsString, IsOptional, IsBoolean, IsEnum, IsNumber, Min } from 'class-validator';
import { SectorType } from '@prisma/client';

// src/sectors/dto/create-sector.dto.ts
export class CreateSectorDto {
  @IsString()
  name: string;

  @IsString()
  code: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  imageId?: string; // Store upload ID instead of image URL

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsBoolean()
  @IsOptional()
  isPremium?: boolean;

  @IsBoolean()
  @IsOptional()
  isRestricted?: boolean;

  @IsEnum(SectorType)
  @IsOptional()
  type?: SectorType;

  @IsString()
  @IsOptional()
  orgId?: string;

  // ✅ NEW
  @IsOptional()
  @IsString()
  requiredPlanId?: string | null;
}