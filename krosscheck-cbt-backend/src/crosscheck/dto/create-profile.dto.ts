// /src/crosscheck/dto/create-profile.dto.ts
import { IsString, IsOptional, IsInt, Min, Max, IsArray, ValidateNested, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

class OlevelResultDto {
  @IsString()
  subjectId: string;

  @IsInt()
  @Min(1)
  @Max(6)
  grade: number;

  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(2)
  sitting?: number;
}

class JambSubjectDto {
  @IsString()
  subjectId: string;

  @IsInt()
  @IsOptional()
  @Min(0)
  @Max(100)
  score?: number;
}

export class CreateProfileDto {
  @IsString()
  @IsOptional()
  fullName?: string;

  @IsInt()
  @IsOptional()
  @Min(0)
  @Max(400)
  jambScore?: number;

  @IsInt()
  @IsOptional()
  @Min(2000)
  @Max(2030)
  jambYear?: number;

  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(2)
  sittings?: number;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => OlevelResultDto)
  olevelResults?: OlevelResultDto[];

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => JambSubjectDto)
  jambSubjects?: JambSubjectDto[];
}