import { IsString, IsOptional, IsNumber, IsEnum, IsDecimal } from 'class-validator';
import { Type } from 'class-transformer';

export enum CourseStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED' // Note: Your model doesn't have ARCHIVED, but you can add it
}

export class CreateCourseDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  thumbnail?: string;

  @IsOptional()
  @IsString()
  level?: string; // Based on your model

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  duration?: number;

  @IsOptional()
  @Type(() => Number)
  price?: number; // Changed from Decimal to number

  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED']) // Based on your model
  status?: string = 'DRAFT';

  @IsOptional()
  @IsString()
  certificateId?: string;

  @IsOptional()
  @IsString()
  finalExamId?: string;

  // No category field in your model
  // No credits field in your model
  // No code field in your model

  // Removed createdBy - will come from request
  // Removed orgId - will come from route param
}