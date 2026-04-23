import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
} from 'class-validator';

export class UpdateSubjectDto {
    @ApiPropertyOptional({ example: 'Further Mathematics' })
    @IsOptional()
    @IsString()
    @MaxLength(150)
    name?: string;

    @ApiPropertyOptional({ example: 'FMT' })
    @IsOptional()
    @IsString()
    @MaxLength(20)
    @Matches(/^[A-Za-z0-9]+$/, {
        message: 'Code must contain only letters and numbers',
    })
    code?: string;

    @ApiPropertyOptional({ example: 'Advanced mathematics for science students' })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;

    @ApiPropertyOptional({ example: false })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}