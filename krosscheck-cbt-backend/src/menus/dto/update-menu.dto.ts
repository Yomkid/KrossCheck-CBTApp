// update-menu.dto.ts
import { IsString, IsOptional, IsBoolean, IsNumber, IsUUID } from 'class-validator';

export class UpdateMenuDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  path?: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsUUID()
  permissionId?: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsNumber()
  order?: number;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  // DO NOT include orgId - it should not be updatable
  // orgId should remain fixed once set
}