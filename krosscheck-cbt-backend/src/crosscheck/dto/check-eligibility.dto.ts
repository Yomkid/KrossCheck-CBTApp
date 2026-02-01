// /src/crosscheck/dto/check-eligibility.dto.ts
// dto/check-eligibility.dto.ts
import { IsUUID, IsOptional } from 'class-validator';

export class CheckEligibilityDto {
  @IsUUID()
  profileId: string;

  @IsUUID()
  courseId: string;

  @IsUUID()
  @IsOptional()
  schoolId?: string;

  @IsUUID()
  admissionYearId: string;
}