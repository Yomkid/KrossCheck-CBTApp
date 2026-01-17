// src/simulator/admin/dto/create-template.dto.ts
import { 
    IsString, 
    IsUUID, 
    IsArray, 
    IsNumber, 
    IsOptional, 
    IsBoolean, 
    IsEnum,
    IsObject,
    Min, 
    Max,
    ArrayMinSize,
    ArrayMaxSize
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTemplateDto {
    @ApiProperty({ example: 'JAMB Practice Test' })
    @IsString()
    name: string;

    @ApiPropertyOptional({ example: 'Standard JAMB preparation simulator' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ example: 'sector-uuid' })
    @IsUUID()
    sectorId: string;

    @ApiProperty({ 
        example: ['exam-1-uuid', 'exam-2-uuid'],
        type: [String]
    })
    @IsArray()
    @ArrayMinSize(2)
    @ArrayMaxSize(8)
    @IsUUID('4', { each: true })
    examIds: string[];

    @ApiProperty({ example: 50, minimum: 10, maximum: 200 })
    @IsNumber()
    @Min(10)
    @Max(200)
    totalQuestions: number;

    @ApiPropertyOptional({ example: 3600 })
    @IsOptional()
    @IsNumber()
    @Min(300)
    @Max(10800)
    duration?: number;

    @ApiPropertyOptional({ 
        enum: ['BALANCED', 'REALISTIC', 'CHALLENGING', 'EASY_PRACTICE', 'CUSTOM'],
        example: 'REALISTIC'
    })
    @IsOptional()
    @IsEnum(['BALANCED', 'REALISTIC', 'CHALLENGING', 'EASY_PRACTICE', 'CUSTOM', 'ALL_DIFFICULTIES'])
    difficultyMode?: string;

    @ApiPropertyOptional({ 
        example: { 'exam-1-uuid': 30, 'exam-2-uuid': 20 }
    })
    @IsOptional()
    @IsObject()
    distribution?: Record<string, number>;

    @ApiPropertyOptional({ 
        example: { easy: 30, medium: 50, hard: 20 }
    })
    @IsOptional()
    @IsObject()
    difficultyDistribution?: {
        easy?: number;
        medium?: number;
        hard?: number;
    };

    @ApiPropertyOptional({ example: true })
    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;
}