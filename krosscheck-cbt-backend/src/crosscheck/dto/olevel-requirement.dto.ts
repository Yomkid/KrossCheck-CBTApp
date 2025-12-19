// /src/crosscheck/dto/olevel-requirement.dto.ts
import { IsString, IsBoolean, IsOptional, IsInt, Min, Max } from 'class-validator';

export class OlevelRequirementDto {
  @IsString()
  subjectId: string;

  @IsInt()
  @Min(1)
  @Max(6)
  minGrade: number;

  @IsBoolean()
  @IsOptional()
  isCompulsory?: boolean;

  @IsString()
  @IsOptional()
  groupKey?: string;
}