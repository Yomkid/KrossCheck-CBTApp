import { IsNumber, IsString, Min } from 'class-validator'

export class DebitWalletDto {
  @IsNumber()
  @Min(1)
  amount: number

  @IsString()
  reference: string

  @IsString()
  category: string
}
