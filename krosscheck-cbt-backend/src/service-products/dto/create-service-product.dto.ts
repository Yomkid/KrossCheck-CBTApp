import { IsEnum, IsString, IsOptional, MinLength, MaxLength } from 'class-validator'
import { AggregatorType } from '@prisma/client'

export class CreateServiceProductDto {
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  code: string
  
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string
  
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string
  
  @IsEnum(AggregatorType)
  activeAggregator: AggregatorType
}