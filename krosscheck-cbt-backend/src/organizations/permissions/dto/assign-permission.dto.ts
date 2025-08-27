// src/permissions/dto/assign-permission.dto.ts
import { IsString } from 'class-validator';

export class AssignPermissionDto {
  @IsString()
  permissionId: string;
}
