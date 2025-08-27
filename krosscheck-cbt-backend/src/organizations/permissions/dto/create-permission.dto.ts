// src/permissions/dto/create-permission.dto.ts
import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreatePermissionDto {
  @IsString({ message: 'Permission name must be a string' })
  @Matches(/^[A-Z][A-Z0-9_]*$/, { 
    message: 'Permission name must start with a letter and contain only uppercase letters, numbers, and underscores' 
  })
  @Length(2, 64, { 
    message: 'Permission name must be between 2 and 64 characters long' 
  })
  name: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  description?: string;
}