// src/subscriptions/subscription-products/dto/subscription-product.dto.ts

import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateSubscriptionProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  /**
   * Stable system key.
   *
   * Example:
   * CBT_SECTOR_ACCESS
   * PROJECTHUB
   * ORGANIZATION
   *
   * Once created, we deliberately do not allow
   * this key to be edited through Update DTO.
   */
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z0-9_]+$/, {
    message:
      'key must contain only uppercase letters, numbers and underscores',
  })
  key: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSubscriptionProductDto {
  /**
   * Notice:
   * `key` is intentionally NOT here.
   *
   * Product keys are system identifiers and should remain stable.
   */

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateSubscriptionProductStatusDto {
  @IsBoolean()
  isActive: boolean;
}