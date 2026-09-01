// src/subscriptions/subscription-products/subscription-products.module.ts

import { Module } from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

import { SubscriptionProductsController } from './subscription-products.controller';

import { SubscriptionProductsService } from './subscription-products.service';

@Module({
  controllers: [
    SubscriptionProductsController,
  ],

  providers: [
    SubscriptionProductsService,
    PrismaService,
  ],

  exports: [
    SubscriptionProductsService,
  ],
})
export class SubscriptionProductsModule {}