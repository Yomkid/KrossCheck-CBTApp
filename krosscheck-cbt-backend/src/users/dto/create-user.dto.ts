// src/users/dto/create-user.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail, IsOptional, IsString, MinLength, IsBoolean,
} from 'class-validator';

export class CreateUserDto {
  /**
   * Email is optional — schools can onboard students who don't have one yet.
   * If omitted a placeholder address is generated so the DB unique constraint holds.
   */
  @ApiProperty({ required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  /**
   * When true the backend sends a "set your password" invite email
   * instead of a verification email. Defaults to false (admin-created accounts
   * are trusted — no verification gate).
   */
  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  sendInvite?: boolean;
}