import { IsInt, IsOptional, IsString, MaxLength, Min, IsEnum } from 'class-validator'

export class CreateExamDto {
  @IsString()
  @MaxLength(200)
  title: string

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string

  @IsOptional()
  @IsInt()
  @Min(1)
  duration?: number // in minutes

  @IsOptional()
  @IsInt()
  @Min(0)
  passingScore?: number

  @IsOptional()
  @IsInt()
  @Min(1)
  maxAttempts?: number

  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

  // ✅ ADD THIS: questionLimit field
  @IsOptional()
  @IsInt()
  @Min(1)
  questionLimit?: number // null means use default (50) in the service

}
