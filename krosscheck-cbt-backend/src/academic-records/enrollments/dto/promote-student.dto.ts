import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class PromoteStudentDto {
    @ApiProperty({ description: 'Session ID to enroll the student into after promotion' })
    @IsUUID()
    @IsNotEmpty()
    newSessionId: string;

    @ApiPropertyOptional({
        description:
            'Target class ID. If omitted, the class progression map is used automatically.',
    })
    @IsOptional()
    @IsUUID()
    toClassId?: string;

    @ApiPropertyOptional({ description: 'Optional note or reason' })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    note?: string;
}