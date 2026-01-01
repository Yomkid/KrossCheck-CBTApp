// dto/run-crosscheck.dto.ts
import { IsInt, IsOptional } from 'class-validator';

export class RunCrosscheckDto {
  @IsInt()
  profileId: string;

  @IsInt()
  courseId: string;

  @IsOptional()
  @IsInt()
  schoolId?: string;

  @IsInt()
  admissionYearId: string;
}
