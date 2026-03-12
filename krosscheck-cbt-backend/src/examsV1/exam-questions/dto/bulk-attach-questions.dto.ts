// src/exams/exam-questions/dto/bulk-attach-questions.dto.ts
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested, IsOptional, IsInt, Min, IsString } from 'class-validator';
import { AttachQuestionDto } from './attach-question.dto';

export class BulkAttachQuestionsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one question is required' })
  @ValidateNested({ each: true })
  @Type(() => AttachQuestionDto)
  questions: AttachQuestionDto[];
}