import { IsInt, IsOptional, Min } from 'class-validator';

export class AttachQuestionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  order?: number = 0;

  @IsOptional()
  @IsInt()
  @Min(1)
  points?: number = 1;

  // existing question id to attach
  // (we pass questionId in body)
  questionId: string;
}
