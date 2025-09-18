// dto/multi-create-question.dto.ts
import { CreateQuestionDto } from './create-question.dto';

export class MultiCreateQuestionDto {
  questions: CreateQuestionDto[];
}
