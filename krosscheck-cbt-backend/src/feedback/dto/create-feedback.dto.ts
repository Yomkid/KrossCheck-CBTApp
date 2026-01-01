// src/feedback/dto/create-feedback.dto.ts
import { IsInt, IsString, IsOptional, IsEmail, Min, Max, IsIn } from 'class-validator';

export class CreateFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @IsIn(['bug', 'feature', 'improvement', 'general', 'ui_ux', 'performance'])
  category: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsEmail()
  userEmail?: string;

  @IsOptional()
  @IsString()
  appVersion?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsString()
  pageUrl?: string;

  @IsOptional()
  metadata?: Record<string, any>;
}