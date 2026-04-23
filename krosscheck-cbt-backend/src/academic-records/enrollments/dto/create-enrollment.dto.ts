import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateEnrollmentDto {
    @ApiProperty({ description: 'Student profile ID' })
    @IsUUID()
    @IsNotEmpty()
    studentId: string;

    @ApiProperty({ description: 'Class ID to enroll the student into' })
    @IsUUID()
    @IsNotEmpty()
    classId: string;

    @ApiProperty({ description: 'Session ID' })
    @IsUUID()
    @IsNotEmpty()
    sessionId: string;

    @ApiPropertyOptional({ description: 'Term ID (optional — enroll per session if omitted)' })
    @IsOptional()
    @IsUUID()
    termId?: string;

    @ApiPropertyOptional({ description: 'Optional note e.g. transfer reason' })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    note?: string;
}