// src/agent/dto/update-agent.dto.ts

import { IsString, IsOptional, IsEnum } from 'class-validator';
import { AgentType } from '@prisma/client';

export class UpdateAgentDto {
  @IsOptional()
  @IsEnum(AgentType)
  type?: AgentType;

  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  businessAddress?: string;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  accountNumber?: string;

  @IsOptional()
  @IsString()
  accountName?: string;
}