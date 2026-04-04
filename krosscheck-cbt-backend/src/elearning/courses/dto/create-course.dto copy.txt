import { IsString, IsOptional, IsNumber, IsEnum, IsUUID, IsDecimal } from 'class-validator';
import { Type } from 'class-transformer';

export enum CourseStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED'
}

export class CreateCourseDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  slug?: string; // Made optional, will be auto-generated if not provided

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  code?: string; // Add course code like "MATH101"

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  credits?: number;

  @IsOptional()
  @IsString()
  thumbnail?: string;

  @IsOptional()
  @IsString()
  level?: string; // BEGINNER, INTERMEDIATE, ADVANCED

  @IsOptional()
  @IsString()
  category?: string; // e.g., "Mathematics", "Programming"

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  duration?: number; // in minutes

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Type(() => Number)
  price?: number;

  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus = CourseStatus.DRAFT;

  @IsOptional()
  @IsString()
  certificateTemplateId?: string;

  @IsOptional()
  @IsString()
  finalExamId?: string;

  @IsOptional()
  @IsString()
  language?: string = 'en';

  @IsOptional()
  @IsString()
  prerequisites?: string;

  @IsOptional()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString({ each: true })
  learningObjectives?: string[];

  // Removed createdBy - this will come from request user
  // Removed orgId - this will come from route parameter
}