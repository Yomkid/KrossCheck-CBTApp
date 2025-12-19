// /src/crosscheck/dto/create-subject.dto.ts
import { IsString, IsBoolean, IsOptional, MaxLength, Matches } from 'class-validator';

export class CreateSubjectDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @MaxLength(10)
  @Matches(/^[A-Z0-9-]+$/, { 
    message: 'Code must contain only uppercase letters, numbers, and hyphens' 
  })
  code: string;

  @IsBoolean()
  @IsOptional()
  isGlobalCompulsory?: boolean;

  @IsBoolean()
  @IsOptional()
  status?: boolean;
}