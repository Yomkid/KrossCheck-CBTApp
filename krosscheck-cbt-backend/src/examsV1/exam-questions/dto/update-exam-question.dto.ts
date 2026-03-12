import { IsOptional, IsInt, Min } from 'class-validator';

export class UpdateExamQuestionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  order?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  points?: number;
}
