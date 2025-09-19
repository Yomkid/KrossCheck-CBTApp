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
  CODE = 'CODE',
  SHORT_ANSWER = 'SHORT_ANSWER',
  MATCHING = 'MATCHING',
  ORDERING = 'ORDERING',
  NUMERICAL = 'NUMERICAL',
  MULTI_SELECT = 'MULTI_SELECT',
  DESCRIPTIVE = 'DESCRIPTIVE',
  FILE_UPLOAD = 'FILE_UPLOAD',
  AUDIO_RESPONSE = 'AUDIO_RESPONSE',
  VIDEO_RESPONSE = 'VIDEO_RESPONSE',
  GRAPHICAL = 'GRAPHICAL',
  HOTSPOT = 'HOTSPOT',
  SURVEY = 'SURVEY',
  POLL = 'POLL',
  RANKING = 'RANKING',
  ESSAY_WITH_MEDIA = 'ESSAY_WITH_MEDIA',
  MULTIPLE_CHOICE_WITH_MEDIA = 'MULTIPLE_CHOICE_WITH_MEDIA',
  TRUE_FALSE_WITH_MEDIA = 'TRUE_FALSE_WITH_MEDIA',
  FILL_IN_THE_BLANK_WITH_MEDIA = 'FILL_IN_THE_BLANK_WITH_MEDIA',
  SHORT_ANSWER_WITH_MEDIA = 'SHORT_ANSWER_WITH_MEDIA',
  MULTI_SELECT_WITH_MEDIA = 'MULTI_SELECT_WITH_MEDIA',
  NUMERICAL_WITH_MEDIA = 'NUMERICAL_WITH_MEDIA',
  ORDERING_WITH_MEDIA = 'ORDERING_WITH_MEDIA',
  MATCHING_WITH_MEDIA = 'MATCHING_WITH_MEDIA',
  DESCRIPTIVE_WITH_MEDIA = 'DESCRIPTIVE_WITH_MEDIA',
  FILE_UPLOAD_WITH_MEDIA = 'FILE_UPLOAD_WITH_MEDIA',
  AUDIO_RESPONSE_WITH_MEDIA = 'AUDIO_RESPONSE_WITH_MEDIA',
  VIDEO_RESPONSE_WITH_MEDIA = 'VIDEO_RESPONSE_WITH_MEDIA',
  GRAPHICAL_WITH_MEDIA = 'GRAPHICAL_WITH_MEDIA',
  HOTSPOT_WITH_MEDIA = 'HOTSPOT_WITH_MEDIA',
  SURVEY_WITH_MEDIA = 'SURVEY_WITH_MEDIA',
  POLL_WITH_MEDIA = 'POLL_WITH_MEDIA',
  RANKING_WITH_MEDIA = 'RANKING_WITH_MEDIA', // etc.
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
