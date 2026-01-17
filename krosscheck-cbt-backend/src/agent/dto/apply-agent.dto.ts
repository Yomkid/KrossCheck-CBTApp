// src/agent/dto/apply-agent.dto.ts

import { IsString, IsEnum, IsOptional, Length, Matches } from 'class-validator';
import { AgentType } from '@prisma/client';

export class ApplyAgentDto {
  @IsEnum(AgentType)
  type: AgentType;

  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  businessAddress?: string;

  @IsString()
  @Length(11, 11)
  @Matches(/^\d{11}$/, { message: 'BVN must be 11 digits' })
  bvn: string;

  @IsString()
  @IsEnum(['NIN', 'PASSPORT', 'DRIVERS_LICENSE'])
  idType: string;

  @IsString()
  idNumber: string;

  @IsString()
  bankName: string;

  @IsString()
  @Length(10, 10)
  @Matches(/^\d{10}$/, { message: 'Account number must be 10 digits' })
  accountNumber: string;

  @IsString()
  accountName: string;

  @IsOptional()
  @IsString()
  referralCode?: string;
}