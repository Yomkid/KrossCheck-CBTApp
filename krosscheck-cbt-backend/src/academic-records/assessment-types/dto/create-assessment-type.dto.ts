import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateAssessmentTypeDto {
    @ApiProperty({ example: 'CA', description: 'Display name' })
    @IsString() @IsNotEmpty() @MaxLength(100) name: string;

    @ApiProperty({ example: 'ca', enum: ['ca', 'exam', 'test', 'assignment', 'project', 'practical'] })
    @IsIn(['ca', 'exam', 'test', 'assignment', 'project', 'practical']) type: string;

    @ApiProperty({ example: 40, description: 'Maximum score for this component' })
    @IsNumber() @Min(1) @Max(100) maxScore: number;

    @ApiPropertyOptional({ example: 1.0, description: 'Weight multiplier when computing total' })
    @IsOptional() @IsNumber() @Min(0.1) weight?: number;

    @ApiPropertyOptional({ example: 1 })
    @IsOptional() @IsInt() @Min(1) order?: number;

    @ApiPropertyOptional({ example: true })
    @IsOptional() @IsBoolean() isActive?: boolean;
}