// dto/run-crosscheck.dto.ts
import { IsUUID, IsOptional } from 'class-validator';

export class RunCrosscheckDto {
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