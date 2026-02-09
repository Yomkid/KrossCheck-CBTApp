import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, IsOptional, IsNotEmpty, IsBoolean, 
  IsNumber, Min, Max, IsEnum, IsDateString, IsDecimal 
} from 'class-validator';
import { Type } from 'class-transformer';

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING'
}

export enum EnrollmentSource {
  DIRECT = 'DIRECT',
  BUNDLE = 'BUNDLE',
  FREE = 'FREE',
  COUPON = 'COUPON',
  INVITE = 'INVITE'
}

export class CreateEnrollmentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  courseId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponId?: string;

  @ApiPropertyOptional({ enum: EnrollmentSource })
  @IsOptional()
  @IsEnum(EnrollmentSource)
  source?: EnrollmentSource;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDecimal()
  pricePaid?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  paymentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class UpdateEnrollmentDto {
  @ApiPropertyOptional({ enum: EnrollmentStatus })
  @IsOptional()
  @IsEnum(EnrollmentStatus)
  status?: EnrollmentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  progress?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  certificateEligible?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  certificateIssued?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  completedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class EnrollmentFilterDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courseId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ enum: EnrollmentStatus })
  @IsOptional()
  @IsEnum(EnrollmentStatus)
  status?: EnrollmentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  hasCertificate?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  enrolledAfter?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  enrolledBefore?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  completedAfter?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  completedBefore?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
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
  startedAt: Date;

  @ApiPropertyOptional()
  completedAt?: Date;

  @ApiProperty({ enum: EnrollmentStatus })
  status: EnrollmentStatus;

  @ApiPropertyOptional()
  expiresAt?: Date;

  @ApiPropertyOptional()
  lastAccessedAt?: Date;

  @ApiProperty()
  certificateEligible: boolean;

  @ApiProperty()
  certificateIssued: boolean;

  @ApiPropertyOptional()
  pricePaid?: number;

  @ApiPropertyOptional()
  paymentId?: string;

  @ApiPropertyOptional()
  couponId?: string;

  @ApiPropertyOptional({ enum: EnrollmentSource })
  source?: EnrollmentSource;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  course: {
    id: string;
    title: string;
    thumbnail?: string;
    duration?: number;
    totalLessons?: number;
    totalStudents?: number;
  };

  @ApiProperty()
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };

  @ApiProperty()
  completedLessons: number;

  @ApiProperty()
  totalLessons: number;

  @ApiProperty()
  timeSpent: number; // in minutes
}

export class EnrollmentStatisticsDto {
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
  averageTimeToComplete: number; // in days

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  refunds: number;

  @ApiProperty()
  netRevenue: number;
}

export class BulkEnrollmentDto {
  @ApiProperty({ type: [String] })
  @IsString({ each: true })
  userIds: string[];

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  courseId: string;

  @ApiPropertyOptional({ enum: EnrollmentSource })
  @IsOptional()
  @IsEnum(EnrollmentSource)
  source?: EnrollmentSource;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDecimal()
  pricePaid?: number;
}

export class TransferEnrollmentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  newUserId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}