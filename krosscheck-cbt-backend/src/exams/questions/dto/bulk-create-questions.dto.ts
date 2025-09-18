import { Type } from 'class-transformer';
import { ValidateNested, IsArray } from 'class-validator';
import { CreateQuestionDto } from './create-question.dto';

export class BulkCreateQuestionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions: CreateQuestionDto[];
}