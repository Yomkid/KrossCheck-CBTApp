// src/feedback/dto/bulk-update-feedback.dto.ts
import { IsArray, IsString, IsIn, IsOptional } from 'class-validator';

export class BulkUpdateFeedbackDto {
  @IsArray()
  @IsString({ each: true })
  ids: string[];

  @IsString()
  @IsIn(['new', 'reviewed', 'in_progress', 'resolved', 'closed'])
  status: string;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}