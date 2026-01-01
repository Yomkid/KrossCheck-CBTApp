// src/feedback/dto/query-feedback.dto.ts
import { IsOptional, IsString, IsInt, Min, Max, IsIn } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class QueryFeedbackDto {
  @IsOptional()
  @IsString()
  @IsIn(['bug', 'feature', 'improvement', 'general', 'ui_ux', 'performance', 'all'])
  @Transform(({ value }) => value === 'all' ? undefined : value)
  category?: string;

  @IsOptional()
  @IsString()
  @IsIn(['new', 'reviewed', 'in_progress', 'resolved', 'closed', 'all'])
  @Transform(({ value }) => value === 'all' ? undefined : value)
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10) || 1)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(({ value }) => {
    const num = parseInt(value, 10);
    return isNaN(num) ? 20 : Math.min(Math.max(num, 1), 100);
  })
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'rating', 'status'])
  sortBy?: string;

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: string;
}