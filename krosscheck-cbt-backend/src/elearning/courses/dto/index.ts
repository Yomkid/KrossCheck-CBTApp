// ============================================
// DTOs - NestJS with class-validator
// src/elearning/courses/dto/index.ts
// ============================================

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsArray,
  IsUUID,
  IsUrl,
  Min,
  Max,
  MinLength,
  MaxLength,
  IsInt
} from 'class-validator';
import { Type } from 'class-transformer';

// ============================================
// COURSE DTOs
// ============================================

export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  EXPERT = 'EXPERT'
}

export class CreateCourseDto {
  @ApiProperty({ example: 'Complete Web Development Bootcamp' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ minLength: 50 })
  @IsString()
  @MinLength(50)
  @MaxLength(5000)
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({ enum: CourseLevel })
  @IsEnum(CourseLevel)
  @IsOptional()
  level?: CourseLevel;

  @ApiPropertyOptional({ example: 15000 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({ default: 'en' })
  @IsString()
  @IsOptional()
  language?: string = 'en';

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(150)
  @IsOptional()
  subtitle?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  learningObjectives?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  requirements?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  targetAudience?: string;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  videoPreviewUrl?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedHours?: number;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @IsOptional()
  enrollmentLimit?: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean = false;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isPrivate?: boolean = false;

  @ApiPropertyOptional({ description: 'Access duration in days' })
  @IsInt()
  @Min(1)
  @IsOptional()
  accessDuration?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  hasDiscussions?: boolean = true;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  hasQA?: boolean = true;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  hasCertificate?: boolean = false;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  categoryIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  tagIds?: string[];

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  orgId?: string;
}

export class UpdateCourseDto {
  @ApiPropertyOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @IsOptional()
  title?: string;

  @ApiPropertyOptional()
  @IsString()
  @MinLength(50)
  @MaxLength(5000)
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({ enum: CourseLevel })
  @IsEnum(CourseLevel)
  @IsOptional()
  level?: CourseLevel;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  hasCertificate?: boolean;
}

export class CourseFilterDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  orgId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ enum: CourseLevel })
  @IsEnum(CourseLevel)
  @IsOptional()
  level?: CourseLevel;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  priceMin?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  priceMax?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isFree?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ enum: ['popular', 'rating', 'newest', 'price_low', 'price_high'] })
  @IsString()
  @IsOptional()
  sortBy?: string;
}

export class CourseResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  slug: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  thumbnail?: string;

  @ApiProperty()
  price: number;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional()
  averageRating?: number;

  @ApiProperty()
  totalStudents: number;

  @ApiProperty()
  createdAt: Date;
}

export class PaginatedCourseResponseDto {
  @ApiProperty({ type: [CourseResponseDto] })
  data: CourseResponseDto[];

  @ApiProperty()
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ============================================
// ENROLLMENT DTOs
// ============================================

export class EnrollUserDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  courseId: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  couponCode?: string;
}

export class MarkLessonCompleteDto {
  @ApiPropertyOptional({ description: 'Watched duration in seconds' })
  @IsInt()
  @Min(0)
  @IsOptional()
  watchedDuration?: number;

  @ApiPropertyOptional({ description: 'Total video duration in seconds' })
  @IsInt()
  @Min(0)
  @IsOptional()
  totalDuration?: number;
}

export class RequestRefundDto {
  @ApiProperty({ minLength: 20 })
  @IsString()
  @MinLength(20)
  @MaxLength(500)
  reason: string;
}

export class EnrollmentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  courseId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  progress: number;

  @ApiProperty()
  status: string;

  @ApiProperty()
  certificateEligible: boolean;

  @ApiProperty()
  startedAt: Date;

  @ApiPropertyOptional()
  completedAt?: Date;
}

export class StudentDashboardDto {
  @ApiProperty()
  enrollments: EnrollmentResponseDto[];

  @ApiProperty()
  stats: {
    totalCourses: number;
    activeCourses: number;
    completedCourses: number;
    totalPoints: number;
    certificates: number;
  };
}

// ============================================
// CERTIFICATE DTOs
// ============================================

export class RequestCertificateDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  courseId: string;
}

export class RevokeCertificateDto {
  @ApiProperty({ minLength: 10 })
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  reason: string;
}

export class CertificateResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  certificateCode: string;

  @ApiProperty()
  courseId: string;

  @ApiProperty()
  userId: string;

  @ApiPropertyOptional()
  pdfUrl?: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  issuedAt: Date;
}

export class VerifyCertificateResponseDto {
  @ApiProperty()
  valid: boolean;

  @ApiPropertyOptional()
  certificate?: {
    code: string;
    studentName: string;
    courseName: string;
    organization: string;
    issuedDate: Date;
    pdfUrl?: string;
  };

  @ApiPropertyOptional()
  message?: string;
}

// ============================================
// MODULE DTOs
// ============================================

export class CreateModuleDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  description?: string;

  @ApiProperty({ default: 1 })
  @IsInt()
  @Min(1)
  order: number = 1;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isOptional?: boolean = false;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @IsOptional()
  unlockAfterDays?: number;
}

export class UpdateModuleDto {
  @ApiPropertyOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @IsOptional()
  title?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @IsOptional()
  order?: number;
}

// ============================================
// LESSON DTOs
// ============================================

export enum LessonType {
  VIDEO = 'VIDEO',
  TEXT = 'TEXT',
  QUIZ = 'QUIZ',
  EXAM = 'EXAM',
  ASSIGNMENT = 'ASSIGNMENT',
  LINK = 'LINK',
  LIVE_SESSION = 'LIVE_SESSION'
}

export class CreateLessonDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({ enum: LessonType })
  @IsEnum(LessonType)
  type: LessonType;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  description?: string;

  @ApiProperty({ default: 1 })
  @IsInt()
  @Min(1)
  order: number = 1;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  videoUrl?: string;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  linkUrl?: string;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  allowPreview?: boolean = false;

  @ApiPropertyOptional({ default: 80 })
  @IsInt()
  @Min(50)
  @Max(100)
  @IsOptional()
  minWatchPercentage?: number = 80;
}

// ============================================
// QUIZ DTOs
// ============================================

export class QuizQuestionDto {
  @ApiProperty()
  @IsString()
  @MinLength(5)
  question: string;

  @ApiProperty({ enum: ['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER'] })
  @IsString()
  type: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  options?: string[];

  @ApiProperty()
  correctAnswer: string | string[];

  @ApiProperty({ default: 1 })
  @IsInt()
  @Min(1)
  points: number = 1;

  @ApiProperty()
  @IsInt()
  @Min(1)
  order: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  explanation?: string;
}

export class CreateQuizDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  description?: string;

  @ApiProperty({ default: 70 })
  @IsInt()
  @Min(0)
  @Max(100)
  passingScore: number = 70;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @IsOptional()
  timeLimit?: number;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @IsOptional()
  maxAttempts?: number;

  @ApiProperty({ type: [QuizQuestionDto] })
  @IsArray()
  questions: QuizQuestionDto[];

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  lessonId?: string;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  moduleId?: string;
}

export class SubmitQuizAnswerDto {
  @ApiProperty()
  @IsUUID()
  questionId: string;

  @ApiProperty()
  answer: string | string[];
}

export class SubmitQuizDto {
  @ApiProperty({ type: [SubmitQuizAnswerDto] })
  @IsArray()
  answers: SubmitQuizAnswerDto[];
}