import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class QueryStudentsDto {
    @ApiPropertyOptional({ description: 'Search by student code, name, or email' })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiPropertyOptional({ enum: ['ACTIVE', 'GRADUATED', 'WITHDRAWN', 'SUSPENDED'] })
    @IsOptional()
    @IsIn(['ACTIVE', 'GRADUATED', 'WITHDRAWN', 'SUSPENDED'])
    status?: string;

    @ApiPropertyOptional({ description: 'Filter by current class ID' })
    @IsOptional()
    @IsUUID()
    classId?: string;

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