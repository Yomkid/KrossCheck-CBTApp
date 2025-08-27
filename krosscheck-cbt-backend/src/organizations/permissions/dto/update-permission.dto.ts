// src/permissions/dto/update-permission.dto.ts
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdatePermissionDto {
  @IsOptional()
  @IsString()
  @Length(0, 200)
  description?: string;
}
