// src/feedback/dto/update-feedback.dto.ts
import { IsOptional, IsString, IsIn, IsInt, Min, Max } from 'class-validator';

export class UpdateFeedbackDto {
  @IsOptional()
  @IsString()
  @IsIn(['new', 'reviewed', 'in_progress', 'resolved', 'closed'])
  status?: string;

  @IsOptional()
  @IsString()
  adminNotes?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsOptional()
  @IsString()
  @IsIn(['bug', 'feature', 'improvement', 'general', 'ui_ux', 'performance'])
  category?: string;
}