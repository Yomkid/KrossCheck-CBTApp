import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsOptional, IsNotEmpty, IsBoolean,
  IsNumber, Min, Max, IsEnum, IsArray,
  IsDateString, IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';

// ── Enums ──────────────────────────────────────────────────────────────────

export enum CourseStatus {
  DRAFT     = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED  = 'ARCHIVED',
}

export enum CourseLevel {
  BEGINNER     = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED     = 'ADVANCED',
  EXPERT       = 'EXPERT',
}

// ── Create ─────────────────────────────────────────────────────────────────

export class CreateCourseDto {
  // ── Core (unchanged) ────────────────────────────────────────────────────

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  thumbnail?: string;

  @ApiPropertyOptional({ enum: CourseLevel })
  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  duration?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  price?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean; 

  @ApiPropertyOptional({ enum: CourseStatus, default: CourseStatus.DRAFT })
  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  certificateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  finalExamId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  enrollmentLimit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  accessDuration?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  // ── NEW: Metadata ────────────────────────────────────────────────────────

  @ApiPropertyOptional({ default: 'en' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'Short tagline shown under the title' })
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({
    description: 'What students will learn — stored as JSON string[]',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  learningObjectives?: string[];

  @ApiPropertyOptional({
    description: 'Prerequisites / requirements — stored as JSON string[]',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirements?: string[];

  @ApiPropertyOptional({ description: 'Who this course is intended for' })
  @IsOptional()
  @IsString()
  targetAudience?: string;

  @ApiPropertyOptional({ description: 'URL of the course preview / trailer video' })
  @IsOptional()
  @IsString()
  videoPreviewUrl?: string;

  @ApiPropertyOptional({ description: 'Estimated total hours to complete the course' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Type(() => Number)
  estimatedHours?: number;

  // ── NEW: Feature flags ───────────────────────────────────────────────────

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  hasDiscussions?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  hasQA?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  hasCertificate?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  hasDownloadables?: boolean;
}

// ── Update ─────────────────────────────────────────────────────────────────

export class UpdateCourseDto {
  // ── Core (unchanged fields, all optional) ───────────────────────────────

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
  thumbnail?: string;

  @ApiPropertyOptional({ enum: CourseLevel })
  @IsOptional()
  @IsEnum(CourseLevel)
  level?: CourseLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  duration?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Type(() => Number)
  price?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean; 

  @ApiPropertyOptional({ enum: CourseStatus })
  @IsOptional()
  @IsEnum(CourseStatus)
  status?: CourseStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  certificateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  enrollmentLimit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  accessDuration?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  // ── NEW: Metadata (all optional for partial update) ──────────────────────

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  learningObjectives?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirements?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  targetAudience?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  videoPreviewUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Type(() => Number)
  estimatedHours?: number;

  // ── NEW: Feature flags ───────────────────────────────────────────────────

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasDiscussions?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasQA?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasCertificate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  hasDownloadables?: boolean;
}

// ── Filter ─────────────────────────────────────────────────────────────────

export class CourseFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  level?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  featured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  private?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  minPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  maxPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tagId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  instructorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  // NEW: filter by feature flags
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  hasCertificate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 10;
}

// ── Publish ────────────────────────────────────────────────────────────────

export class PublishCourseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  publishedAt?: string;
}

// ── Add Instructor ─────────────────────────────────────────────────────────

export class AddInstructorDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Role ID from the Role table' })
  @IsString()
  @IsNotEmpty()
  roleId: string;
}

// ── Response DTOs ──────────────────────────────────────────────────────────

export class CourseResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() slug: string;
  @ApiProperty() title: string;
  @ApiPropertyOptional() subtitle?: string;
  @ApiPropertyOptional() description?: string;
  @ApiPropertyOptional() thumbnail?: string;
  @ApiPropertyOptional() videoPreviewUrl?: string;
  @ApiPropertyOptional({ enum: CourseLevel }) level?: CourseLevel;
  @ApiProperty() duration?: number;
  @ApiPropertyOptional() estimatedHours?: number;
  @ApiProperty() price?: number;
  @ApiProperty() isPublic: boolean;
  @ApiProperty({ enum: CourseStatus }) status: CourseStatus;
  @ApiProperty() isFeatured: boolean;
  @ApiProperty() isPrivate: boolean;
  @ApiProperty() language: string;
  @ApiPropertyOptional() targetAudience?: string;
  @ApiPropertyOptional() learningObjectives?: string[];
  @ApiPropertyOptional() requirements?: string[];
  @ApiProperty() hasDiscussions: boolean;
  @ApiProperty() hasQA: boolean;
  @ApiProperty() hasCertificate: boolean;
  @ApiProperty() hasDownloadables: boolean;
  @ApiProperty() enrollmentLimit?: number;
  @ApiProperty() currentEnrollments: number;
  @ApiProperty() totalLessons: number;
  @ApiProperty() totalDuration: number;
  @ApiProperty() averageRating?: number;
  @ApiProperty() totalReviews: number;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
  @ApiProperty() publishedAt?: Date;
  @ApiProperty() orgId: string;
  @ApiProperty() categories: any[];
  @ApiProperty() tags: any[];
  @ApiProperty() instructors: any[];
}

export class CourseStatisticsDto {
  @ApiProperty() courseId: string;
  @ApiProperty() title: string;
  @ApiProperty() totalEnrollments: number;
  @ApiProperty() activeEnrollments: number;
  @ApiProperty() completedEnrollments: number;
  @ApiProperty() completionRate: number;
  @ApiProperty() averageProgress: number;
  @ApiProperty() averageRating: number;
  @ApiProperty() totalRevenue: number;
  @ApiProperty() refundAmount: number;
  @ApiProperty() netRevenue: number;
}