import { IsNumber, IsString, IsUrl, Min } from 'class-validator'

export class FundWalletDto {
  @IsNumber()
  @Min(100)
  amount: number

  // @IsUrl()
  // callbackUrl: string;

  @IsString()
  callbackUrl: string;

}
