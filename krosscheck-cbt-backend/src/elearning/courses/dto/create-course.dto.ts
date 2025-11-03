import { IsString, IsOptional, IsNumber, IsDecimal, IsEnum, IsUUID } from 'class-validator';
import { Decimal } from '@prisma/client/runtime/library';

export class CreateCourseDto {
  @IsString()
  title: string;

  @IsString()
  slug: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  thumbnail?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  price?: any; // For decimal handling

  @IsOptional()
  @IsString()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: string;

  @IsOptional()
  @IsString()
  certificateId?: string;

  @IsOptional()
  @IsString()
  finalExamId?: string;

  @IsString()
  createdBy: string;
    orgId: any;
}