// src/organizations/dto/create-organization.dto.ts
import { IsString, IsOptional, Length } from 'class-validator';

export class CreateOrganizationDto {
  @IsString()
  @Length(2, 100)
  name: string;

  @IsOptional()
  @IsString()
  @Length(2, 50)
  slug?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
