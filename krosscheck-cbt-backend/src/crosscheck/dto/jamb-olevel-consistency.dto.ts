// /src/crosscheck/dto/jamb-olevel-consistency.dto.ts
import { IsArray, IsString, IsUUID, ValidateNested, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class JambSubjectForConsistencyDto {
  @IsString()
  subjectId: string;
}

class OlevelResultForConsistencyDto {
  @IsString()
  subjectId: string;

  @IsInt()
  @Min(1)
  @Max(9)
  grade: number;
}

export class JambOlevelConsistencyDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JambSubjectForConsistencyDto)
  jambSubjects: JambSubjectForConsistencyDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OlevelResultForConsistencyDto)
  olevelResults: OlevelResultForConsistencyDto[];
}