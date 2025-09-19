// src/exams/exam-questions/dto/attach-question.dto.ts
import { IsInt, IsOptional, Min, IsString, IsNotEmpty } from 'class-validator';

export class AttachQuestionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  order?: number = 0;

  @IsOptional()
  @IsInt()
  @Min(1)
  points?: number = 1;

  @IsString()
  @IsNotEmpty({ message: 'questionId is required' })
  questionId: string;
}