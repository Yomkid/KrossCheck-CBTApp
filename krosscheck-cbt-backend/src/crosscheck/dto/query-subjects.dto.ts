// /src/crosscheck/dto/query-subjects.dto.ts
import { IsString, IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class QuerySubjectsDto {
  @IsString()
  @IsOptional()
  search?: string;

  @IsEnum(['active', 'inactive', 'all'])
  @IsOptional()
  status?: string;

  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;
}