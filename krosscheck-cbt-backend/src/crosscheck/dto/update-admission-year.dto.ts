// /src/crosscheck/dto/update-admission-year.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateAdmissionYearDto } from './create-admission-year.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateAdmissionYearDto extends PartialType(CreateAdmissionYearDto) {
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}