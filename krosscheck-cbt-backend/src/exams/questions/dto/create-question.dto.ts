import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { OptionDto } from './option.dto';
import { MediaDto } from './media.dto';

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  FILL_IN_THE_BLANK = 'FILL_IN_THE_BLANK',
  ESSAY = 'ESSAY',
}

export enum DifficultyLevel {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export class CreateQuestionDto {
  @IsString()
  text: string;

  @IsOptional()
  @IsEnum(QuestionType, {
    message:
      'type must be one of MULTIPLE_CHOICE, TRUE_FALSE, FILL_IN_THE_BLANK, ESSAY',
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.trim().toUpperCase().replace(/ /g, '_') as QuestionType;
    }
    return value;
  })
  type: QuestionType = QuestionType.MULTIPLE_CHOICE;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OptionDto)
  options?: OptionDto[];

  @IsOptional()
  @IsString({ each: true })
  answer?: string | string[];

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsEnum(DifficultyLevel, {
    message: 'difficulty must be EASY, MEDIUM, or HARD',
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.trim().toUpperCase() as DifficultyLevel;
    }
    return value;
  })
  difficulty?: DifficultyLevel;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => MediaDto)
  media?: MediaDto;
}
