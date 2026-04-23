// /src/crosscheck/dto/create-admission-year.dto.ts
import { IsInt, IsOptional, IsBoolean, Min, Max } from 'class-validator';

export class CreateAdmissionYearDto {
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

