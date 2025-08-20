// src/organizations/dto/update-member-role.dto.ts
import { IsString } from 'class-validator';

export class UpdateMemberRoleDto {
  @IsString()
  roleId: string;
}
