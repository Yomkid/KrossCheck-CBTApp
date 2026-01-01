import { IsString, IsNumber, IsBoolean, IsOptional, Min, MinLength, MaxLength } from 'class-validator'

export class UpdateServiceVariationDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string
  
  @IsOptional()
  @IsNumber()
  @Min(0)
  aggregatorPrice?: number
  
  @IsOptional()
  @IsNumber()
  @Min(0)
  sellingPrice?: number
  
  @IsOptional()
  @IsBoolean()
  fixedPrice?: boolean
  
  @IsOptional()
  @IsBoolean()
  isActive?: boolean
}