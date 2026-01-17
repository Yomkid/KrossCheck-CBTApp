// export class ApproveAgentDto {
//   agentId: string
//   approved: boolean
// }

// src/agent/dto/approve-agent.dto.ts

import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';

export class ApproveAgentDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  customCommissionRate?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}