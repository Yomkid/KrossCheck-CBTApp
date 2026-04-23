// /src/crosscheck/dto/jamb-only-check.dto.ts
import { IsArray, IsOptional, IsString, IsUUID, ValidateNested, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class JambSubjectDto {
  @IsString()
  subjectId: string;

  @IsInt()
  @IsOptional()
  @Min(0)
  @Max(100)
  score?: number;
}

export class JambOnlyCheckDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JambSubjectDto)
  jambSubjects: JambSubjectDto[];

  @IsInt()
  @IsOptional()
  @Min(0)
  @Max(400)
  jambScore?: number;

  @IsString()
  @IsUUID()
  @IsOptional()
  schoolId?: string;

  @IsString()
  @IsUUID()
  admissionYearId: string;
}