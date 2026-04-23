// /src/crosscheck/dto/create-general-cutoff.dto.ts
import { IsString, IsInt, Min, Max } from 'class-validator';

export class CreateGeneralCutoffDto {
  @IsString()
  schoolCategoryId: string;

  @IsInt()
  @Min(0)
  @Max(400)
  minScore: number;
}