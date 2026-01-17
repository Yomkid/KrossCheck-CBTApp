// src/simulator/dto/start-simulator.dto.ts
import {
    IsUUID,
    IsArray,
    IsNumber,
    IsOptional,
    IsEnum,
    IsObject,
    IsBoolean,
    Min,
    Max,
    ArrayMinSize,
    ArrayMaxSize,
    ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StartSimulatorDto {
    @ApiProperty({
        example: '11272adb-51d5-42d0-a5bc-56e59ad788c8',
        description: 'Sector ID'
    })
    @IsUUID('4')
    sectorId: string;

    @ApiProperty({
        example: ['f4dfda17-e58e-44dc-8361-30949ad318bc', '926d198b-2402-4240-9d83-f6dc05763721'],
        description: 'Array of exam IDs to include in simulator',
        type: [String]
    })
    @IsArray()
    @ArrayMinSize(2, { message: 'Select at least 2 subjects/exams' })
    @ArrayMaxSize(8, { message: 'Maximum 8 subjects allowed' })
    @IsUUID('4', { each: true, message: 'Each exam ID must be a valid UUID' })
    examIds: string[];

    @ApiProperty({
        example: 20,
        minimum: 10,
        maximum: 200,
        description: 'Total number of questions'
    })
    @Type(() => Number)
    @IsNumber({}, { message: 'Total questions must be a number' })
    @Min(10, { message: 'Minimum 10 questions required' })
    @Max(200, { message: 'Maximum 200 questions allowed' })
    totalQuestions: number;

    @ApiPropertyOptional({
        example: 1200,
        description: 'Duration in seconds (5 min - 3 hours)',
        minimum: 300,
        maximum: 10800
    })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(300)
    @Max(10800)
    duration?: number;

    @ApiPropertyOptional({
        example: { 'exam-uuid-1': 10, 'exam-uuid-2': 10 },
        description: 'Custom distribution of questions per exam'
    })
    @IsOptional()
    @IsObject()
    distribution?: Record<string, number>;

    @ApiPropertyOptional({
        enum: ['BALANCED', 'REALISTIC', 'CUSTOM', 'ALL_DIFFICULTIES', 'CHALLENGING', 'EASY_PRACTICE'],
        example: 'REALISTIC',
        default: 'REALISTIC'
    })
    @IsOptional()
    @IsEnum(['BALANCED', 'REALISTIC', 'CUSTOM', 'ALL_DIFFICULTIES', 'CHALLENGING', 'EASY_PRACTICE'])
    difficultyMode?: string;

    @ApiPropertyOptional({
        example: { easy: 30, medium: 50, hard: 20 },
        description: 'Custom difficulty distribution (percentages must sum to 100)'
    })
    @IsOptional()
    @IsObject()
    difficultyDistribution?: {
        easy?: number;
        medium?: number;
        hard?: number;
    };

    @ApiPropertyOptional({
        example: true,
        default: true
    })
    @IsOptional()
    @IsBoolean()
    timed?: boolean;

    @ApiPropertyOptional({
        enum: ['RANDOM', 'DIFFICULTY_BASED', 'TOPIC_BASED'],
        example: 'RANDOM'
    })
    @IsOptional()
    @IsEnum(['RANDOM', 'DIFFICULTY_BASED', 'TOPIC_BASED'])
    selectionStrategy?: string;

    // Add to StartSimulatorDto
    @ApiPropertyOptional({
        example: true,
        default: true,
        description: 'Allow reviewing correct answers after submission'
    })
    @IsOptional()
    @IsBoolean()
    allowReview?: boolean;


    @ApiPropertyOptional({
        example: false,
        default: false,
        description: 'Practice mode - Get instant feedback on each answer'
    })
    @IsOptional()
    @IsBoolean()
    practiceMode?: boolean;
}