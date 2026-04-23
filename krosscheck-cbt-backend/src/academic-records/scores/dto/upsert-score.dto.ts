import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsUUID, Min } from 'class-validator';

export class UpsertScoreDto {
  @ApiProperty() @IsUUID() @IsNotEmpty() studentId: string;
  @ApiProperty() @IsUUID() @IsNotEmpty() classSubjectId: string;
  @ApiProperty() @IsUUID() @IsNotEmpty() assessmentTypeId: string;
  @ApiProperty() @IsUUID() @IsNotEmpty() termId: string;
  @ApiProperty({ example: 35 }) @IsNumber() @Min(0) score: number;
}