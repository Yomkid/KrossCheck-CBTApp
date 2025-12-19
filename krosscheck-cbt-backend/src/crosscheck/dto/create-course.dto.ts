// /src/crosscheck/dto/create-course.dto.ts
import { IsString, IsBoolean, IsOptional, MaxLength } from 'class-validator';

export class CreateCourseDto {
  @IsString()
  @MaxLength(200)
  name: string;

  @IsString()
  category: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsBoolean()
  @IsOptional()
  status?: boolean;
}