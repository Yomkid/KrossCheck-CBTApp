// dto/run-crosscheck.dto.ts
import { IsInt, IsOptional } from 'class-validator';

export class RunCrosscheckDto {
  @IsInt()
  profileId: number;

  @IsInt()
  courseId: number;

  @IsOptional()
  @IsInt()
  schoolId?: number;

  @IsInt()
  yearId: number;
}
