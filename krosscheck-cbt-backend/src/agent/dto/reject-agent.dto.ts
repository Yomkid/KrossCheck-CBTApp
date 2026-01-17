// src/agent/dto/reject-agent.dto.ts

import { IsOptional, IsString } from 'class-validator';

export class RejectAgentDto {
  @IsString()
  reason: string;

  @IsString()
  @IsOptional()
  notes?: string;
}