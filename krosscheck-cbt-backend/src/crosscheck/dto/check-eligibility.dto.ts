// /src/crosscheck/dto/check-eligibility.dto.ts
import { IsInt, IsOptional } from 'class-validator';

export class CheckEligibilityDto {
  @IsInt()
  profileId: string;

  @IsInt()
  courseId: string;

  @IsInt()
  admissionYearId: string;

  @IsInt()
  @IsOptional()
  schoolId?: string;
}