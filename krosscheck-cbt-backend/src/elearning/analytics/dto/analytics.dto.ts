import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsDateString, IsNumber, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export enum DateRange {
  TODAY = 'today',
  YESTERDAY = 'yesterday',
  LAST_7_DAYS = 'last7days',
  LAST_30_DAYS = 'last30days',
  THIS_MONTH = 'thismonth',
  LAST_MONTH = 'lastmonth',
  THIS_YEAR = 'thisyear',
  CUSTOM = 'custom'
}

export class AnalyticsFilterDto {
  @ApiPropertyOptional({ enum: DateRange, default: DateRange.LAST_30_DAYS })
  @IsOptional()
  @IsEnum(DateRange)
  dateRange?: DateRange = DateRange.LAST_30_DAYS;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;
}

export class CourseAnalyticsResponseDto {
  @ApiProperty()
  courseId: string;

  @ApiProperty()
  courseTitle: string;

  @ApiProperty()
  totalEnrollments: number;

  @ApiProperty()
  activeEnrollments: number;

  @ApiProperty()
  completedEnrollments: number;

  @ApiProperty()
  completionRate: number;

  @ApiProperty()
  averageProgress: number;

  @ApiProperty()
  averageRating: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  refundAmount: number;

  @ApiProperty()
  netRevenue: number;
}

export class StudentAnalyticsResponseDto {
  @ApiProperty()
  userId: string;

  @ApiProperty()
  userEmail: string;

  @ApiProperty()
  totalCourses: number;

  @ApiProperty()
  completedCourses: number;

  @ApiProperty()
  averageProgress: number;

  @ApiProperty()
  totalTimeSpent: number; // in minutes

  @ApiProperty()
  quizScores: number;

  @ApiProperty()
  lastActive: Date;
}

export class PlatformAnalyticsResponseDto {
  @ApiProperty()
  totalCourses: number;

  @ApiProperty()
  totalStudents: number;

  @ApiProperty()
  totalInstructors: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  monthlyRevenue: number[];

  @ApiProperty()
  enrollmentGrowth: number;

  @ApiProperty()
  topCourses: CourseAnalyticsResponseDto[];

  @ApiProperty()
  activeStudents: number;
}

