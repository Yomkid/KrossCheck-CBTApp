// src/organizations/dto/accept-invite.dto.ts
import { IsString } from 'class-validator';

export class AcceptInviteDto {
  @IsString()
  token: string;
}
