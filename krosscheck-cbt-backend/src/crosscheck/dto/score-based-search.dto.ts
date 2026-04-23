// /src/crosscheck/dto/score-based-search.dto.ts
import { IsInt, IsOptional, IsString, IsUUID, Min, Max } from 'class-validator';

export class ScoreBasedSearchDto {
  @IsInt()
  @Min(0)
  @Max(400)
  jambScore: number;

  @IsString()
  @IsUUID()
  @IsOptional()
  schoolId?: string;

  @IsString()
  @IsUUID()
  admissionYearId: string;
}