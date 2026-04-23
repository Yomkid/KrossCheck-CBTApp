import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class QueryScoresDto {
    @ApiPropertyOptional() @IsOptional() @IsUUID() termId?: string;
    @ApiPropertyOptional() @IsOptional() @IsUUID() classSubjectId?: string;
    @ApiPropertyOptional() @IsOptional() @IsUUID() studentId?: string;
    @ApiPropertyOptional() @IsOptional() @IsUUID() assessmentTypeId?: string;
    @ApiPropertyOptional() @IsOptional() isPublished?: string;
    @ApiPropertyOptional({ default: 0 }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) skip?: number;
    @ApiPropertyOptional({ default: 50 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) take?: number;
}