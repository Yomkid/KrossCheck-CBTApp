// src/simulator/dto/flag-question.dto.ts
import { IsUUID, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FlagQuestionDto {
    @ApiProperty({ example: 'question-uuid' })
    @IsUUID()
    questionId: string;

    @ApiProperty({ example: true })
    @IsBoolean()
    isFlagged: boolean;
}