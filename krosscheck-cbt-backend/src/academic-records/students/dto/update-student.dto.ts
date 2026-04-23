import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsDateString,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';

export class UpdateStudentDto {
    @ApiPropertyOptional({ example: 'KC/2025/001' })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    studentCode?: string;

    @ApiPropertyOptional({ example: 'https://cdn.example.com/passports/updated.jpg' })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    passportUrl?: string;

    @ApiPropertyOptional({ description: 'Move student to a different class' })
    @IsOptional()
    @IsUUID()
    currentClassId?: string;

    @ApiPropertyOptional({ example: '2025-09-01' })
    @IsOptional()
    @IsDateString()
    admittedAt?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
}