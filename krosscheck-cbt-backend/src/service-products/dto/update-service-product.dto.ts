import { IsEnum, IsString, IsOptional, IsBoolean, MaxLength } from 'class-validator'
import { PartialType } from '@nestjs/mapped-types'
import { CreateServiceProductDto } from './create-service-product.dto'

export class UpdateServiceProductDto extends PartialType(CreateServiceProductDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}