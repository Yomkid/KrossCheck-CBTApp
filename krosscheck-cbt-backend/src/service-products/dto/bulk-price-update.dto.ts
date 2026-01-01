import { IsNumber, IsBoolean, Min, Max } from 'class-validator'

export class BulkPriceUpdateDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  percentage: number
  
  @IsBoolean()
  isIncrease: boolean
}