// backend: dto/plan.dto.ts
import { IsString, IsNumber, IsBoolean, IsOptional, IsPositive } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';


export class CreatePlanDto {
    @IsString()
    name: string;

    @IsString()
    code: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsNumber()
    @IsPositive()
    price: number;

    @IsString()
    billingCycle: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean = true;

    @IsOptional()
    features?: Record<string, any>;
}

export class UpdatePlanDto extends PartialType(CreatePlanDto) {}