import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateAssessmentTypeDto {
    @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) name?: string;
    @ApiPropertyOptional({ enum: ['ca', 'exam', 'test', 'assignment', 'project', 'practical'] })
    @IsOptional() @IsIn(['ca', 'exam', 'test', 'assignment', 'project', 'practical']) type?: string;
    @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) @Max(100) maxScore?: number;
    @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0.1) weight?: number;
    @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) order?: number;
    @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}