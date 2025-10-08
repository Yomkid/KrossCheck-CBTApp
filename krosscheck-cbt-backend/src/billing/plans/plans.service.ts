import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  async createPlan(data: { name: string; code: string; price: number; billingCycle: string; description?: string }) {
    return this.prisma.plan.create({
      data: {
        ...data,
        features: { default: true }, // placeholder for now
      },
    });
  }

  async findAll() {
    return this.prisma.plan.findMany();
  }
}
