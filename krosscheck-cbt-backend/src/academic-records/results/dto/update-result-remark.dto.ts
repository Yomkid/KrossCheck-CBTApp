import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateResultRemarkDto {
    @ApiProperty({ example: 'Good performance, keep it up' })
    @IsString() @IsNotEmpty() @MaxLength(500) remark: string;
}