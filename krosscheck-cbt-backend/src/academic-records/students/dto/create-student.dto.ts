import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsDateString,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';

export class CreateStudentDto {
    @ApiProperty({
        description: 'User ID to link as a student — must already be an org member',
        example: 'uuid-of-user',
    })
    @IsUUID()
    @IsNotEmpty()
    userId: string;

    @ApiPropertyOptional({
        description: 'Custom student code. Auto-generated (YEAR/SEQUENCE) if omitted.',
        example: 'KC/2025/001',
    })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    studentCode?: string;

    @ApiPropertyOptional({
        description: 'URL of the student passport photo for report cards',
        example: 'https://cdn.example.com/passports/student-001.jpg',
    })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    passportUrl?: string;

    @ApiPropertyOptional({
        description: 'Class ID to assign the student to on creation',
    })
    @IsOptional()
    @IsUUID()
    currentClassId?: string;

    @ApiPropertyOptional({
        description: 'Admission date. Defaults to today.',
        example: '2025-09-01',
    })
    @IsOptional()
    @IsDateString()
    admittedAt?: string;

    @ApiPropertyOptional({
        description: 'Any additional metadata to store on the profile',
    })
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
}