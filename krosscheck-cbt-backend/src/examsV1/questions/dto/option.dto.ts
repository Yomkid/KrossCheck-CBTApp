import { IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { MediaDto } from './media.dto';

export class OptionDto {
  @IsString()
  key: string; // "A", "B", "C", etc.

  @IsString()
  text: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MediaDto)
  media?: MediaDto;
}