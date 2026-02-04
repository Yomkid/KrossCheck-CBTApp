// backend: dto/plan.dto.ts
import { IsString, IsNumber, IsBoolean, IsOptional, IsPositive } from 'class-validator';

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

// export class UpdatePlanDto extends CreatePlanDto {
//     @IsOptional()
//     override name?: string;

//     @IsOptional()
//     override code?: string;

//     @IsOptional()
//     override price?: number;

//     @IsOptional()
//     override billingCycle?: string;
// }