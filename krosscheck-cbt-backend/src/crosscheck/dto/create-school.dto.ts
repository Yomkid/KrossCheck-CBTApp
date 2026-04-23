// /src/crosscheck/dto/create-school.dto.ts
import { IsString, IsBoolean, IsOptional } from 'class-validator';

export class CreateSchoolDto {
    @IsString()
    name: string;

    @IsString()
    categoryId: string;

    @IsString()
    ownership: string;

    @IsBoolean()
    @IsOptional()
    status?: boolean;
}