// backend: plans.service.ts

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

import {
  CreatePlanDto,
  UpdatePlanDto,
} from './dto/plan.dto';

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ============================================================
  // HELPERS
  // ============================================================

  private async validateSubscriptionProduct(
    subscriptionProductId: string,
  ) {
    const product =
      await this.prisma.subscriptionProduct.findUnique({
        where: {
          id: subscriptionProductId,
        },
      });

    if (!product) {
      throw new BadRequestException(
        'Selected subscription product does not exist',
      );
    }

    if (!product.isActive) {
      throw new BadRequestException(
        `The subscription product "${product.name}" is inactive`,
      );
    }

    return product;
  }

  // ============================================================
  // CREATE
  // ============================================================

  async createPlan(
    createPlanDto: CreatePlanDto,
  ) {
    const existingPlan =
      await this.prisma.plan.findUnique({
        where: {
          code:
            createPlanDto.code,
        },
      });

    if (existingPlan) {
      throw new BadRequestException(
        `Plan with code ${createPlanDto.code} already exists`,
      );
    }

    await this.validateSubscriptionProduct(
      createPlanDto.subscriptionProductId,
    );

    return this.prisma.plan.create({
      data: {
        name:
          createPlanDto.name.trim(),

        code:
          createPlanDto.code
            .trim()
            .toUpperCase(),

        description:
          createPlanDto.description?.trim() ||
          null,

        price:
          createPlanDto.price,

        billingCycle:
          createPlanDto.billingCycle,

        features:
          createPlanDto.features ||
          {},

        isActive:
          createPlanDto.isActive ??
          true,

        subscriptionProductId:
          createPlanDto.subscriptionProductId,
      },

      include: {
        planEntitlements:
          true,

        subscriptionProduct:
          true,

        _count: {
          select: {
            subscriptions:
              true,

            requiredBySectors:
              true,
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
    billingCycle?: string;
    productKey?: string;
  }) {
    const where: any = {};

    if (
      filters?.isActive !== undefined
    ) {
      where.isActive =
        filters.isActive;
    }

    if (
      filters?.billingCycle
    ) {
      where.billingCycle =
        filters.billingCycle;
    }

    if (
      filters?.productKey
    ) {
      where.subscriptionProduct = {
        key:
          filters.productKey,
      };
    }

    const plans =
      await this.prisma.plan.findMany({
        where,

        include: {
          planEntitlements:
            true,

          subscriptionProduct:
            true,

          _count: {
            select: {
              subscriptions:
                true,

              requiredBySectors:
                true,
            },
          },
        },

        orderBy: {
          price: 'asc',
        },
      });

    /**
     * Flatten counts into convenient frontend fields.
     */
    return plans.map(
      (plan) => ({
        ...plan,

        subscriptionCount:
          plan._count
            .subscriptions,

        sectorCount:
          plan._count
            .requiredBySectors,
      }),
    );
  }

  // ============================================================
  // FIND ONE
  // ============================================================

  async findOne(
    id: string,
  ) {
    const plan =
      await this.prisma.plan.findUnique({
        where: {
          id,
        },

        include: {
          planEntitlements:
            true,

          subscriptionProduct:
            true,

          _count: {
            select: {
              subscriptions:
                true,

              requiredBySectors:
                true,
            },
          },
        },
      });

    if (!plan) {
      throw new NotFoundException(
        `Plan with ID ${id} not found`,
      );
    }

    return {
      ...plan,

      subscriptionCount:
        plan._count
          .subscriptions,

      sectorCount:
        plan._count
          .requiredBySectors,
    };
  }

  // ============================================================
  // UPDATE
  // ============================================================

  async update(
    id: string,
    updatePlanDto: UpdatePlanDto,
  ) {
    await this.findOne(id);

    if (
      updatePlanDto.code
    ) {
      const existingWithCode =
        await this.prisma.plan.findFirst({
          where: {
            code:
              updatePlanDto.code,

            NOT: {
              id,
            },
          },
        });

      if (
        existingWithCode
      ) {
        throw new BadRequestException(
          `Plan with code ${updatePlanDto.code} already exists`,
        );
      }
    }

    if (
      updatePlanDto.subscriptionProductId
    ) {
      await this.validateSubscriptionProduct(
        updatePlanDto.subscriptionProductId,
      );
    }

    await this.prisma.plan.update({
      where: {
        id,
      },

      data: {
        ...(updatePlanDto.name !==
        undefined
          ? {
              name:
                updatePlanDto.name.trim(),
            }
          : {}),

        ...(updatePlanDto.code !==
        undefined
          ? {
              code:
                updatePlanDto.code
                  .trim()
                  .toUpperCase(),
            }
          : {}),

        ...(updatePlanDto.description !==
        undefined
          ? {
              description:
                updatePlanDto.description?.trim() ||
                null,
            }
          : {}),

        ...(updatePlanDto.price !==
        undefined
          ? {
              price:
                updatePlanDto.price,
            }
          : {}),

        ...(updatePlanDto.billingCycle !==
        undefined
          ? {
              billingCycle:
                updatePlanDto.billingCycle,
            }
          : {}),

        ...(updatePlanDto.features !==
        undefined
          ? {
              features:
                updatePlanDto.features,
            }
          : {}),

        ...(updatePlanDto.isActive !==
        undefined
          ? {
              isActive:
                updatePlanDto.isActive,
            }
          : {}),

        ...(updatePlanDto.subscriptionProductId !==
        undefined
          ? {
              subscriptionProductId:
                updatePlanDto.subscriptionProductId,
            }
          : {}),
      },
    });

    return this.findOne(
      id,
    );
  }

  // ============================================================
  // DELETE
  // ============================================================

  async remove(
    id: string,
  ) {
    await this.findOne(
      id,
    );

    const [
      subscriptionCount,
      sectorCount,
    ] = await Promise.all([
      this.prisma.subscription.count({
        where: {
          planId: id,
        },
      }),

      this.prisma.sector.count({
        where: {
          requiredPlanId:
            id,
        },
      }),
    ]);

    if (
      subscriptionCount >
        0 ||
      sectorCount > 0
    ) {
      const reasons: string[] =
        [];

      if (
        subscriptionCount >
        0
      ) {
        reasons.push(
          `${subscriptionCount} subscription${subscriptionCount === 1 ? '' : 's'}`,
        );
      }

      if (
        sectorCount >
        0
      ) {
        reasons.push(
          `${sectorCount} sector${sectorCount === 1 ? '' : 's'}`,
        );
      }

      throw new BadRequestException(
        `Cannot delete this plan because it is being used by ${reasons.join(
          ' and ',
        )}. Deactivate it instead.`,
      );
    }

    return this.prisma.plan.delete({
      where: {
        id,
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
    await this.findOne(
      id,
    );

    await this.prisma.plan.update({
      where: {
        id,
      },

      data: {
        isActive,
      },
    });

    return this.findOne(
      id,
    );
  }

  // ============================================================
  // FIND BY CODE
  // ============================================================

  async findByCode(
    code: string,
  ) {
    const plan =
      await this.prisma.plan.findUnique({
        where: {
          code,
        },

        include: {
          planEntitlements:
            true,

          subscriptionProduct:
            true,
        },
      });

    if (!plan) {
      throw new NotFoundException(
        `Plan with code ${code} not found`,
      );
    }

    return plan;
  }

  // ============================================================
  // ACTIVE
  // ============================================================

  async findActivePlans() {
    return this.prisma.plan.findMany({
      where: {
        isActive: true,

        subscriptionProduct: {
          isActive: true,
        },
      },

      include: {
        planEntitlements:
          true,

        subscriptionProduct:
          true,
      },

      orderBy: {
        price: 'asc',
      },
    });
  }
}