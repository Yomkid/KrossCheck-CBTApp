// src/elearning/assignments/dto/assignment.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, IsOptional, IsDateString, IsNumber, IsArray, 
  IsBoolean, IsNotEmpty, Max, Min, IsEnum 
} from 'class-validator';
import { Type } from 'class-transformer';

// NOTE: Your Prisma Assignment model doesn't have 'status' field
// Remove these enums if not in schema
// export enum AssignmentStatus {
//   DRAFT = 'DRAFT',
//   PUBLISHED = 'PUBLISHED',
//   ARCHIVED = 'ARCHIVED'
// }

// export enum SubmissionStatus {
//   PENDING = 'PENDING',
//   SUBMITTED = 'SUBMITTED',
//   LATE = 'LATE',
//   GRADED = 'GRADED',
//   OVERDUE = 'OVERDUE'
// }

export class CreateAssignmentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  moduleId: string; // REQUIRED - matches Prisma schema

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fileUrl?: string; // From Prisma schema

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string; // From Prisma schema

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  totalMarks?: number; // From Prisma schema

  // Remove fields that don't exist in your Prisma schema:
  // - instructions, availableFrom, availableUntil, status, 
  // - allowLateSubmission, latePenalty, allowResubmission, 
  // - maxAttempts, allowedFileTypes, maxFileSize, requiresReview
}

export class UpdateAssignmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fileUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  totalMarks?: number;

  // Remove fields that don't exist in schema
}

export class SubmitAssignmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fileUrl?: string; // From Prisma schema (single file, not array)

  // Note: textSubmission doesn't exist in schema
  // @ApiPropertyOptional()
  // @IsOptional()
  // @IsString()
  // textSubmission?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fileUrls?: string[]; // Keep for compatibility, but will use first one
}

export class GradeAssignmentDto {
  @ApiProperty()
  @IsNumber()
  @Min(0)
  score: number; // Maps to 'grade' field in Prisma

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  feedback?: string;
}

export class AssignmentFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  moduleId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueBefore?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueAfter?: string;

  // Remove status filter - not in schema
  // @ApiPropertyOptional()
  // @IsOptional()
  // @IsString()
  // status?: string;
}