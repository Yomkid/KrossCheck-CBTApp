// /src/crosscheck/dto/check-eligibility.dto.ts

import { IsUUID, IsOptional, IsString, IsNumber, IsArray, ValidateNested, Min, Max, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

// Nested DTOs for O'Level results and JAMB subjects
export class OlevelResultDto {
  @IsUUID()
  subjectId: string;
  
  @IsNumber()
  @Min(1)
  @Max(9)
  grade: number;
  
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(2)
  sitting?: number;
}

export class JambSubjectDetailDto {
  @IsUUID()
  subjectId: string;
  
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  score?: number;
}

export class CheckEligibilityDto {
  // For existing profile check
  @IsOptional()
  @IsUUID()
  profileId?: string;
  
  // For self-check
  @IsOptional()
  @IsBoolean()
  checkForSelf?: boolean;
  
  @IsOptional()
  @IsString()
  userId?: string;
  
  // For checking others
  @IsOptional()
  @IsString()
  fullName?: string;
  
  @IsOptional()
  @IsBoolean()
  isTemporary?: boolean;
  
  // Academic details
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(400)
  jambScore?: number;
  
  @IsOptional()
  @IsNumber()
  @Min(2000)
  @Max(2030)
  jambYear?: number;
  
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(2)
  sittings?: number;
  
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OlevelResultDto)
  olevelResults?: OlevelResultDto[];
  
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JambSubjectDetailDto)
  jambSubjects?: JambSubjectDetailDto[];
  
  // Course and school (required for check)
  @IsUUID()
  courseId: string;
  
  @IsOptional()
  @IsUUID()
  schoolId?: string;
  
  @IsUUID()
  admissionYearId: string;
}