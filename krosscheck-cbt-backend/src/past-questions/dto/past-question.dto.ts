import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PastQuestionSemester, PastQuestionStatus } from '@prisma/client';

const optionalTrimmedString = () =>
  Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  );

export class CreatePastQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  institution: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  @optionalTrimmedString()
  school?: string;
  @IsOptional()
  @IsString()
  @MaxLength(180)
  @optionalTrimmedString()
  department?: string;
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @optionalTrimmedString()
  programme?: string;
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @optionalTrimmedString()
  level?: string;

  @IsOptional()
  @IsEnum(PastQuestionSemester)
  semester?: PastQuestionSemester;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  courseCode: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  courseTitle: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @optionalTrimmedString()
  academicSession?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(new Date().getFullYear() + 1)
  examinationYear: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @optionalTrimmedString()
  examinationType?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string' || !value.trim()) return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return value
        .split(',')
        .map((item: string) => item.trim())
        .filter(Boolean);
    }
  })
  @IsArray()
  @IsString({ each: true })
  tags: string[] = [];
}

export class QueryPastQuestionsDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() institution?: string;
  @IsOptional() @IsString() department?: string;
  @IsOptional() @IsString() programme?: string;
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsString() courseCode?: string;
  @IsOptional() @IsString() courseTitle?: string;
  @IsOptional() @IsEnum(PastQuestionSemester) semester?: PastQuestionSemester;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  examinationYear?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 12;
}

export class AdminQueryPastQuestionsDto extends QueryPastQuestionsDto {
  @IsOptional()
  @IsEnum(PastQuestionStatus)
  status?: PastQuestionStatus;
}

export class ReviewPastQuestionDto {
  @IsEnum(PastQuestionStatus)
  status: PastQuestionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNote?: string;
}

export class ReportPastQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  reason: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  details?: string;
}
