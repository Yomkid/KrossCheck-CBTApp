import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class SetProgressionDto {
  @ApiProperty({
    description: 'ID of the class students will be promoted into',
    example: 'uuid-of-ss2',
  })
  @IsUUID()
  toClassId: string;
}