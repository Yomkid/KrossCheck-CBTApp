import { IsArray, IsOptional, IsString, MaxLength, IsIn, ValidateIf } from 'class-validator';

export class CreateQuestionDto {
  @IsString()
  @MaxLength(2000)
  text: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  type?: string = 'MULTIPLE_CHOICE';

  // options as object e.g. { A: "opt1", B: "opt2" }
  @IsOptional()
  @ValidateIf((v) => v.type === 'MULTIPLE_CHOICE')
  options?: Record<string, string>;

  @IsString()
  correctAnswer: string;

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsString()
  @IsIn(['EASY', 'MEDIUM', 'HARD'])
  difficulty?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
