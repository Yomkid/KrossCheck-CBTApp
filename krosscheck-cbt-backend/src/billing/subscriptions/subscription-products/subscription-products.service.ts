// src/subscriptions/subscription-products/subscription-products.service.ts

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

import {
  CreateSubscriptionProductDto,
  UpdateSubscriptionProductDto,
} from './dto/subscription-product.dto';

@Injectable()
export class SubscriptionProductsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ============================================================
  // CREATE
  // ============================================================

  async create(
    dto: CreateSubscriptionProductDto,
  ) {
    const key = dto.key
      .trim()
      .toUpperCase();

    const existing =
      await this.prisma.subscriptionProduct.findUnique({
        where: {
          key,
        },
      });

    if (existing) {
      throw new BadRequestException(
        `Subscription product with key "${key}" already exists`,
      );
    }

    return this.prisma.subscriptionProduct.create({
      data: {
        name: dto.name.trim(),

        key,

        description:
          dto.description?.trim() || null,

        isActive:
          dto.isActive ?? true,
      },

      include: {
        _count: {
          select: {
            plans: true,
          },
        },
      },
    });
  }

  // ============================================================
  // FIND ALL
  // ============================================================

  async findAll(filters?: {
    isActive?: boolean;
    search?: string;
  }) {
    const where: any = {};

    if (
      filters?.isActive !== undefined
    ) {
      where.isActive =
        filters.isActive;
    }

    if (filters?.search?.trim()) {
      const search =
        filters.search.trim();

      where.OR = [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },

        {
          key: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    return this.prisma.subscriptionProduct.findMany({
      where,

      include: {
        _count: {
          select: {
            plans: true,
          },
        },
      },

      orderBy: [
        {
          isActive: 'desc',
        },

        {
          name: 'asc',
        },
      ],
    });
  }

  // ============================================================
  // FIND ONE
  // ============================================================

  async findOne(id: string) {
    const product =
      await this.prisma.subscriptionProduct.findUnique({
        where: {
          id,
        },

        include: {
          plans: {
            orderBy: {
              price: 'asc',
            },

            include: {
              planEntitlements: true,
            },
          },

          _count: {
            select: {
              plans: true,
            },
          },
        },
      });

    if (!product) {
      throw new NotFoundException(
        `Subscription product with ID ${id} not found`,
      );
    }

    return product;
  }

  // ============================================================
  // UPDATE
  // ============================================================

  async update(
    id: string,
    dto: UpdateSubscriptionProductDto,
  ) {
    await this.findOne(id);

    return this.prisma.subscriptionProduct.update({
      where: {
        id,
      },

      data: {
        ...(dto.name !== undefined
          ? {
              name:
                dto.name.trim(),
            }
          : {}),

        ...(dto.description !==
        undefined
          ? {
              description:
                dto.description.trim() ||
                null,
            }
          : {}),
      },

      include: {
        _count: {
          select: {
            plans: true,
          },
        },
      },
    });
  }

  // ============================================================
  // STATUS
  // ============================================================

  async toggleStatus(
    id: string,
    isActive: boolean,
  ) {
    await this.findOne(id);

    return this.prisma.subscriptionProduct.update({
      where: {
        id,
      },

      data: {
        isActive,
      },

      include: {
        _count: {
          select: {
            plans: true,
          },
        },
      },
    });
  }

  // ============================================================
  // DELETE
  // ============================================================

  async remove(id: string) {
    const product =
      await this.findOne(id);

    const planCount =
      product._count.plans;

    if (planCount > 0) {
      throw new BadRequestException(
        `Cannot delete this subscription product because it has ${planCount} plan${planCount === 1 ? '' : 's'} attached. Deactivate it instead.`,
      );
    }

    return this.prisma.subscriptionProduct.delete({
      where: {
        id,
      },
    });
  }
}