import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSectorDto {
  @IsString()
  @IsNotEmpty()
  name: string;
  code: string;

  @IsString()
  @IsOptional()
  description?: string;
}
