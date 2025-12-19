// /src/crosscheck/dto/jamb-subject.dto.ts
import { IsString, IsBoolean, IsOptional, IsInt } from 'class-validator';

export class JambSubjectDto {
  @IsString()
  subjectId: string;

  @IsBoolean()
  @IsOptional()
  isCompulsory?: boolean;

  @IsString()
  @IsOptional()
  groupKey?: string;

  @IsInt()
  @IsOptional()
  order?: number;
}