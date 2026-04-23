import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class BulkPromoteDto {
    @ApiProperty({ description: 'Class ID to promote students from' })
    @IsUUID()
    @IsNotEmpty()
    fromClassId: string;

    @ApiProperty({ description: 'Session ID students are currently enrolled in' })
    @IsUUID()
    @IsNotEmpty()
    fromSessionId: string;

    @ApiProperty({ description: 'Session ID to enroll students into after promotion' })
    @IsUUID()
    @IsNotEmpty()
    toSessionId: string;

    @ApiPropertyOptional({
        description:
            'Target class ID. If omitted, uses the progression map for fromClassId.',
    })
    @IsOptional()
    @IsUUID()
    toClassId?: string;

    @ApiPropertyOptional({ description: 'Optional note applied to all promoted enrollments' })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    note?: string;
}