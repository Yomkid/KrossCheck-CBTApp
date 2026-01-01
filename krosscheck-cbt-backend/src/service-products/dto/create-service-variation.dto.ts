import { IsString, IsNumber, IsBoolean, Min, MinLength, MaxLength } from 'class-validator'

export class CreateServiceVariationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  variationCode: string
  
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string
  
  @IsNumber()
  @Min(0)
  aggregatorPrice: number
  
  @IsNumber()
  @Min(0)
  sellingPrice: number
  
  @IsBoolean()
  fixedPrice: boolean
}