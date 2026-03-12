import { IsOptional, IsBoolean } from 'class-validator';

export class StartAttemptDto {
  @IsOptional()
  @IsBoolean()
  allowPartial?: boolean = false; // future use
}
