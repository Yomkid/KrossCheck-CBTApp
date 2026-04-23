// /src/crosscheck/dto/olevel-only-check.dto.ts
import { IsArray, IsOptional, IsString, IsUUID, ValidateNested, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class OlevelSubjectDto {
  @IsString()
  subjectId: string;

  @IsInt()
  @Min(1)
  @Max(9)
  grade: number;

  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(2)
  sitting?: number;
}

export class OlevelOnlyCheckDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OlevelSubjectDto)
  olevelResults: OlevelSubjectDto[];

  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(2)
  sittings?: number;

  @IsString()
  @IsUUID()
  @IsOptional()
  schoolId?: string;

  @IsString()
  @IsUUID()
  admissionYearId: string;
}