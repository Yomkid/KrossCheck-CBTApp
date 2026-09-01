// backend: dto/plan.dto.ts
import { IsString, IsNumber, IsBoolean, IsOptional, IsPositive, IsObject, IsUUID, Matches, Min } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';


export class CreatePlanDto {
  @IsString()
  name: string;

  @IsString()
  @Matches(/^[A-Z0-9_]+$/)
  code: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsString()
  billingCycle: string;

  @IsOptional()
  @IsObject()
  features?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsUUID()
  subscriptionProductId: string;
}

export class UpdatePlanDto extends PartialType(CreatePlanDto) {}