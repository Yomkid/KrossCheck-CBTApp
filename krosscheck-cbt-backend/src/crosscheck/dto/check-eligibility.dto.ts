// /src/crosscheck/dto/check-eligibility.dto.ts
import { IsInt, IsOptional } from 'class-validator';

export class CheckEligibilityDto {
  @IsInt()
  profileId: number;

  @IsInt()
  courseId: number;

  @IsInt()
  admissionYearId: number;

  @IsInt()
  @IsOptional()
  schoolId?: number;
}