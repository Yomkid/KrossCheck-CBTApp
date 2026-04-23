import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class PublishSummaryDto {
    @ApiProperty() @IsUUID() @IsNotEmpty() classId: string;
    @ApiProperty() @IsUUID() @IsNotEmpty() termId: string;
}