import { IsString, IsOptional, IsBoolean, IsEnum, IsNumber, Min } from 'class-validator';
import { SectorType } from '@prisma/client';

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
  image?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsBoolean()
  @IsOptional()
  isPremium?: boolean;

  @IsBoolean()
  @IsOptional()
  isRestricted?: boolean;

  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @IsEnum(SectorType)
  @IsOptional()
  type?: SectorType;

  @IsString()
  @IsOptional()
  orgId?: string;
}