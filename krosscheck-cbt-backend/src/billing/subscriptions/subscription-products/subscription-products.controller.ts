// src/subscriptions/subscription-products/subscription-products.controller.ts

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';

import { SubscriptionProductsService } from './subscription-products.service';

import {
  CreateSubscriptionProductDto,
  UpdateSubscriptionProductDto,
  UpdateSubscriptionProductStatusDto,
} from './dto/subscription-product.dto';

@Controller('subscription-products')
@UseGuards(JwtAuthGuard)
export class SubscriptionProductsController {
  constructor(
    private readonly subscriptionProductsService:
      SubscriptionProductsService,
  ) {}

  // ============================================================
  // CREATE
  // ============================================================

  @Post()
  create(
    @Body()
    dto: CreateSubscriptionProductDto,
  ) {
    return this.subscriptionProductsService.create(
      dto,
    );
  }

  // ============================================================
  // LIST
  // ============================================================

  @Get()
  findAll(
    @Query('isActive')
    isActive?: string,

    @Query('search')
    search?: string,
  ) {
    return this.subscriptionProductsService.findAll({
      isActive:
        isActive === undefined
          ? undefined
          : isActive === 'true',

      search,
    });
  }

  // ============================================================
  // STATUS
  //
  // IMPORTANT:
  // static route pattern before @Get(':id') is not required
  // here because HTTP method differs, but keeping structure clear.
  // ============================================================

  @Patch(':id/status')
  toggleStatus(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,

    @Body()
    dto: UpdateSubscriptionProductStatusDto,
  ) {
    return this.subscriptionProductsService.toggleStatus(
      id,
      dto.isActive,
    );
  }

  // ============================================================
  // GET ONE
  // ============================================================

  @Get(':id')
  findOne(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,
  ) {
    return this.subscriptionProductsService.findOne(
      id,
    );
  }

  // ============================================================
  // UPDATE
  // ============================================================

  @Patch(':id')
  update(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,

    @Body()
    dto: UpdateSubscriptionProductDto,
  ) {
    return this.subscriptionProductsService.update(
      id,
      dto,
    );
  }

  // ============================================================
  // DELETE
  // ============================================================

  @Delete(':id')
  @HttpCode(
    HttpStatus.NO_CONTENT,
  )
  async remove(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,
  ) {
    await this.subscriptionProductsService.remove(
      id,
    );
  }
}