import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class QueryEnrollmentsDto {
    @ApiPropertyOptional({ description: 'Filter by student profile ID' })
    @IsOptional()
    @IsUUID()
    studentId?: string;

    @ApiPropertyOptional({ description: 'Filter by class ID' })
    @IsOptional()
    @IsUUID()
    classId?: string;

    @ApiPropertyOptional({ description: 'Filter by session ID' })
    @IsOptional()
    @IsUUID()
    sessionId?: string;

    @ApiPropertyOptional({
        enum: ['ACTIVE', 'PROMOTED', 'REPEATED', 'GRADUATED', 'TRANSFERRED', 'WITHDRAWN'],
    })
    @IsOptional()
    @IsIn(['ACTIVE', 'PROMOTED', 'REPEATED', 'GRADUATED', 'TRANSFERRED', 'WITHDRAWN'])
    status?: string;

    @ApiPropertyOptional({ default: 0 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    skip?: number;

    @ApiPropertyOptional({ default: 25 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    take?: number;
}