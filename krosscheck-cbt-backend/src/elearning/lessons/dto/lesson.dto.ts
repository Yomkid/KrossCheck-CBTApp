// ============================================
// LESSON DTOs - Professional & Schema-Aligned
// src/elearning/lessons/dto/lesson.dto.ts
// ============================================

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsBoolean,
  IsNumber,
  Min,
  Max,
  IsEnum,
  IsArray,
  IsUrl,
  IsUUID,
  ValidateNested,
  MinLength,
  MaxLength,
  IsInt,
} from 'class-validator';
import { Type } from 'class-transformer';

// ============================================
// ENUMS (Matching Prisma Schema)
// ============================================

export enum LessonType {
  VIDEO = 'VIDEO',
  TEXT = 'TEXT',
  QUIZ = 'QUIZ',
  EXAM = 'EXAM',
  ASSIGNMENT = 'ASSIGNMENT',
  LINK = 'LINK',
  LIVE_SESSION = 'LIVE_SESSION',
}

export enum VideoProvider {
  YOUTUBE = 'YOUTUBE',
  VIMEO = 'VIMEO',
  WISTIA = 'WISTIA',
  CUSTOM = 'CUSTOM',
}

export enum CompletionCriteria {
  VIDEO_COMPLETE = 'VIDEO_COMPLETE',
  TIME_SPENT = 'TIME_SPENT',
  MANUAL = 'MANUAL',
  QUIZ_PASS = 'QUIZ_PASS',
  EXAM_PASS = 'EXAM_PASS',
}

// ============================================
// TYPES & INTERFACES
// ============================================
export interface LessonProgressData {
  completed: boolean;
  completedAt: Date | null | undefined;
  currentTime: number | null | undefined;
  percentage: number;
  viewCount: number;
  totalDuration: number;
  completedDuration: number;
}

// ============================================
// CREATE LESSON DTO
// ============================================

export class CreateLessonDto {
  @ApiProperty({
    description: 'Lesson title',
    example: 'Introduction to JavaScript Variables',
    minLength: 3,
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({
    description: 'Module ID this lesson belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  moduleId: string;

  @ApiPropertyOptional({
    description: 'Detailed lesson description',
    example: 'Learn about var, let, and const in JavaScript',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({
    enum: LessonType,
    description: 'Type of lesson content',
    example: LessonType.VIDEO,
  })
  @IsEnum(LessonType)
  type: LessonType;

  // Content References (based on Prisma schema)
  @ApiPropertyOptional({
    description: 'Content ID for TEXT type lessons',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  contentId?: string;

  @ApiPropertyOptional({
    description: 'Exam ID for EXAM type lessons',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  examId?: string;

  @ApiPropertyOptional({
    description: 'Link URL for LINK type lessons',
    example: 'https://example.com/resource',
  })
  @IsOptional()
  @IsUrl()
  linkUrl?: string;

  // Video-specific fields (from Prisma schema)
  @ApiPropertyOptional({
    description: 'Video URL for VIDEO type lessons',
    example: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
  })
  @IsOptional()
  @IsUrl()
  videoUrl?: string;

  @ApiPropertyOptional({
    enum: VideoProvider,
    description: 'Video hosting provider',
    example: VideoProvider.YOUTUBE,
  })
  @IsOptional()
  @IsEnum(VideoProvider)
  videoProvider?: VideoProvider;

  @ApiPropertyOptional({
    description: 'Video duration in seconds (for precise tracking)',
    example: 900,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  videoDuration?: number;

  @ApiPropertyOptional({
    description: 'Lesson duration in minutes',
    example: 15,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  duration?: number;

  // Lesson settings (from Prisma schema)
  @ApiPropertyOptional({
    description: 'Whether this lesson is optional for course completion',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isOptional?: boolean;

  @ApiPropertyOptional({
    description: 'Allow students to download lesson content',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  allowDownload?: boolean;

  @ApiPropertyOptional({
    description: 'Allow non-enrolled users to preview this lesson',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  allowPreview?: boolean;

  // Completion tracking (from Prisma schema)
  @ApiPropertyOptional({
    enum: CompletionCriteria,
    description: 'How to determine if lesson is complete',
    example: CompletionCriteria.VIDEO_COMPLETE,
  })
  @IsOptional()
  @IsEnum(CompletionCriteria)
  completionCriteria?: CompletionCriteria;

  @ApiPropertyOptional({
    description: 'Minimum percentage of video to watch for completion (default 80%)',
    example: 80,
    minimum: 50,
    maximum: 100,
  })
  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(100)
  @Type(() => Number)
  minWatchPercentage?: number;

  @ApiPropertyOptional({
    description: 'Required time spent in seconds (for TIME_SPENT criteria)',
    example: 600,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  requiredTime?: number;

  @ApiPropertyOptional({
    description: 'Minimum passing score for quiz/exam (0-100)',
    example: 70,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  passingScore?: number;

  // Attachments
  @ApiPropertyOptional({
    description: 'Array of file URLs to attach to lesson',
    type: [String],
    example: ['https://cdn.example.com/file1.pdf', 'https://cdn.example.com/file2.pdf'],
  })
  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  attachments?: string[];
}

// ============================================
// UPDATE LESSON DTO
// ============================================

export class UpdateLessonDto extends PartialType(CreateLessonDto) {
  @ApiPropertyOptional({
    description: 'Publish/unpublish the lesson',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isPublished?: boolean;
}

// ============================================
// LESSON FILTER DTO
// ============================================

export class LessonFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by module ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  moduleId?: string;

  @ApiPropertyOptional({
    description: 'Filter by course ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  courseId?: string;

  @ApiPropertyOptional({
    description: 'Filter by published status',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  published?: boolean;

  @ApiPropertyOptional({
    description: 'Filter by optional status',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  optional?: boolean;

  @ApiPropertyOptional({
    enum: LessonType,
    description: 'Filter by lesson type',
    example: LessonType.VIDEO,
  })
  @IsOptional()
  @IsEnum(LessonType)
  type?: LessonType;

  @ApiPropertyOptional({
    description: 'Search in title and description',
    example: 'javascript',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

// ============================================
// LESSON ORDER UPDATE DTO
// ============================================

export class UpdateLessonOrderDto {
  @ApiProperty({
    type: [String],
    description: 'Ordered array of lesson IDs',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  lessonIds: string[];
}

// ============================================
// TRACK LESSON PROGRESS DTO
// ============================================

export class TrackLessonProgressDto {
  @ApiPropertyOptional({
    description: 'Current video position in seconds',
    example: 450,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  currentTime?: number;

  @ApiPropertyOptional({
    description: 'Manually mark lesson as completed',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  completed?: boolean;

  @ApiPropertyOptional({
    description: 'Completion percentage (0-100)',
    example: 85,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  percentage?: number;
}

// ============================================
// BULK UPDATE DTOs
// ============================================

export class BulkLessonUpdateItemDto {
  @ApiProperty({
    description: 'Lesson ID to update',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @ApiPropertyOptional({
    description: 'New title',
    example: 'Updated Lesson Title',
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({
    description: 'New description',
    example: 'Updated description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Publish status',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isPublished?: boolean;
}

export class BulkLessonUpdateDto {
  @ApiProperty({
    type: [BulkLessonUpdateItemDto],
    description: 'Array of lessons to update',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkLessonUpdateItemDto)
  lessons: BulkLessonUpdateItemDto[];

  @ApiPropertyOptional({
    description: 'Publish all lessons in the batch',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  publishAll?: boolean;
}

// ============================================
// RESPONSE DTOs
// ============================================

export class LessonProgressResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  lessonId: string;

  @ApiProperty({ example: true })
  completed: boolean;

  @ApiPropertyOptional()
  completedAt?: Date;

  @ApiPropertyOptional({ example: 450 })
  currentTime?: number;

  @ApiPropertyOptional({ example: 85 })
  percentage?: number;

  @ApiProperty({ example: 5 })
  viewCount: number;

  @ApiProperty({ example: 900 })
  totalDuration: number;

  @ApiProperty({ example: 750 })
  completedDuration: number;
}

export class LessonResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ enum: LessonType })
  type: LessonType;

  @ApiPropertyOptional()
  contentId?: string;

  @ApiPropertyOptional()
  examId?: string;

  @ApiPropertyOptional()
  linkUrl?: string;

  @ApiPropertyOptional()
  videoUrl?: string;

  @ApiPropertyOptional({ enum: VideoProvider })
  videoProvider?: VideoProvider;

  @ApiProperty()
  moduleId: string;

  @ApiProperty()
  order: number;

  @ApiPropertyOptional()
  duration?: number;

  @ApiPropertyOptional()
  videoDuration?: number;

  @ApiProperty()
  isOptional: boolean;

  @ApiProperty()
  isPublished: boolean;

  @ApiProperty()
  allowDownload: boolean;

  @ApiProperty()
  allowPreview: boolean;

  @ApiPropertyOptional({ enum: CompletionCriteria })
  completionCriteria?: CompletionCriteria;

  @ApiPropertyOptional()
  minWatchPercentage?: number;

  @ApiPropertyOptional()
  requiredTime?: number;

  @ApiPropertyOptional()
  passingScore?: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  attachments: any[];

  @ApiPropertyOptional()
  content?: any;

  @ApiPropertyOptional()
  exam?: any;

  @ApiPropertyOptional()
  progress?: {
    completed: boolean;
    completedAt?: Date;
    currentTime?: number;
    percentage?: number;
  };
}

export class LessonStatsResponseDto {
  @ApiProperty()
  totalLessons: number;

  @ApiProperty()
  totalVideoLessons: number;

  @ApiProperty()
  totalQuizLessons: number;

  @ApiProperty()
  totalTextLessons: number;

  @ApiProperty()
  totalViews: number;

  @ApiProperty()
  totalCompletions: number;

  @ApiProperty()
  averageCompletionRate: number;

  @ApiProperty()
  lessons: Array<{
    id: string;
    title: string;
    type: string;
    viewCount: number;
    completionCount: number;
    completionRate: number;
  }>;
}