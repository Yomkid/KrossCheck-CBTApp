import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsNotEmpty, IsNumber, IsUUID, Min, ValidateNested } from 'class-validator';

class ScoreEntryDto {
    @IsUUID() @IsNotEmpty() studentId: string;
    @IsUUID() @IsNotEmpty() assessmentTypeId: string;
    @IsNumber() @Min(0) score: number;
}

export class BulkUpsertScoresDto {
    @ApiProperty() @IsUUID() @IsNotEmpty() classSubjectId: string;
    @ApiProperty() @IsUUID() @IsNotEmpty() termId: string;

    @ApiProperty({ type: [ScoreEntryDto] })
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => ScoreEntryDto)
    entries: ScoreEntryDto[];
}