// backend: plans.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) { }

  async createPlan(createPlanDto: CreatePlanDto) {
    // Check if code already exists
    const existingPlan = await this.prisma.plan.findUnique({
      where: { code: createPlanDto.code },
    });

    if (existingPlan) {
      throw new BadRequestException(`Plan with code ${createPlanDto.code} already exists`);
    }

    return this.prisma.plan.create({
      data: {
        ...createPlanDto,
        features: createPlanDto.features || {},
      },
    });
  }

  // PlansService — replace findAll with this
  async findAll(filters?: { isActive?: boolean; billingCycle?: string; productKey?: string }) {
    const where: any = {};
    if (filters?.isActive !== undefined) where.isActive = filters.isActive;
    if (filters?.billingCycle) where.billingCycle = filters.billingCycle;
    if (filters?.productKey) where.subscriptionProduct  = { key: filters.productKey };
    return this.prisma.plan.findMany({
      where,
      include: { planEntitlements: true, subscriptionProduct: true },
      orderBy: { price: 'asc' },
    });
  }

  async findOne(id: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { id },
    });

    if (!plan) {
      throw new NotFoundException(`Plan with ID ${id} not found`);
    }

    return plan;
  }

  async update(id: string, updatePlanDto: UpdatePlanDto) {
    // Check if plan exists
    await this.findOne(id);

    // If updating code, check for duplicates
    if (updatePlanDto.code) {
      const existingWithCode = await this.prisma.plan.findFirst({
        where: {
          code: updatePlanDto.code,
          NOT: { id },
        },
      });

      if (existingWithCode) {
        throw new BadRequestException(`Plan with code ${updatePlanDto.code} already exists`);
      }
    }

    return this.prisma.plan.update({
      where: { id },
      data: {
        ...updatePlanDto,
        features: updatePlanDto.features || undefined,
      },
    });
  }

  async remove(id: string) {
    // Check if plan exists
    await this.findOne(id);

    // Check if plan has any subscriptions
    const subscriptionCount = await this.prisma.subscription.count({
      where: { planId: id },
    });

    if (subscriptionCount > 0) {
      throw new BadRequestException(
        `Cannot delete plan with ${subscriptionCount} active subscription(s). Deactivate it instead.`
      );
    }

    return this.prisma.plan.delete({
      where: { id },
    });
  }

  async toggleStatus(id: string, isActive: boolean) {
    await this.findOne(id);

    return this.prisma.plan.update({
      where: { id },
      data: { isActive },
    });
  }

  async findByCode(code: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { code },
    });

    if (!plan) {
      throw new NotFoundException(`Plan with code ${code} not found`);
    }

    return plan;
  }

  async findActivePlans() {
    return this.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });
  }
}