// src/agent/agent-commission.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AgentStatus } from '@prisma/client';

@Injectable()
export class AgentCommissionService {
  private readonly logger = new Logger(AgentCommissionService.name);

  constructor(private prisma: PrismaService) { }

  /**
   * Record agent commission
   */
  async recordCommission(params: {
    agentId: string;
    amount: number;
    reference: string;
    service: string;
    serviceProductId?: string;
    vendedPinId?: string;
    customerReference?: string;
    metadata?: any;
  }) {
    const {
      agentId,
      amount,
      reference,
      service,
      serviceProductId,
      vendedPinId,
      customerReference,
      metadata,
    } = params;

    this.logger.log(`Recording commission: ${reference} for agent ${agentId} (₦${amount})`);

    // Check if commission already exists (idempotency)
    const existingCommission = await this.prisma.agentCommission.findUnique({
      where: { reference },
    });

    if (existingCommission) {
      this.logger.warn(`Commission already recorded: ${reference}`);
      return existingCommission;
    }

    // Create commission record
    const commission = await this.prisma.agentCommission.create({
      data: {
        agentId,
        amount,
        reference,
        service,
        serviceProductId,
        vendedPinId,
        customerReference,
        metadata,
      },
    });

    // Update agent's total commission
    await this.prisma.agentProfile.update({
      where: { userId: agentId },
      data: {
        totalCommission: {
          increment: amount,
        },
        totalSales: {
          increment: 1,
        },
      },
    });

    this.logger.log(`✅ Commission recorded: ${reference} (₦${amount})`);

    return commission;
  }

  /**
   * Get agent commissions
   */
  async getAgentCommissions(
    agentId: string,
    filters: {
      page?: number;
      limit?: number;
      service?: string;
      startDate?: Date;
      endDate?: Date;
    }
  ) {
    const { page = 1, limit = 20, service, startDate, endDate } = filters;

    const where: any = { agentId };

    if (service) {
      where.service = service;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = startDate;
      }
      if (endDate) {
        where.createdAt.lte = endDate;
      }
    }

    const [commissions, total] = await Promise.all([
      this.prisma.agentCommission.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.agentCommission.count({ where }),
    ]);

    return {
      commissions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get commission summary
   */
  async getCommissionSummary(agentId: string) {
    const agent = await this.prisma.agentProfile.findUnique({
      where: { userId: agentId },
      select: {
        totalSales: true,
        totalCommission: true,
      },
    });

    if (!agent) {
      return {
        totalEarned: 0,
        totalSales: 0,
        thisMonth: 0,
        lastMonth: 0,
      };
    }

    // Get this month's commission
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const thisMonthCommissions = await this.prisma.agentCommission.aggregate({
      where: {
        agentId,
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      _sum: {
        amount: true,
      },
    });

    // Get last month's commission
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const lastMonthCommissions = await this.prisma.agentCommission.aggregate({
      where: {
        agentId,
        createdAt: {
          gte: startOfLastMonth,
          lte: endOfLastMonth,
        },
      },
      _sum: {
        amount: true,
      },
    });

    return {
      totalEarned: Number(agent.totalCommission),
      totalSales: Number(agent.totalSales),
      thisMonth: Number(thisMonthCommissions._sum.amount || 0),
      lastMonth: Number(lastMonthCommissions._sum.amount || 0),
    };
  }

  /**
   * Get agent sales history
   */
  async getAgentSales(
    agentId: string,
    filters: {
      page?: number;
      limit?: number;
      service?: string;
    }
  ) {
    const { page = 1, limit = 20, service } = filters;

    const where: any = { agentId };

    if (service) {
      where.ServiceProduct = {
        code: service,
      };
    }

    const [sales, total] = await Promise.all([
      this.prisma.vendedPin.findMany({
        where,
        include: {
          ServiceProduct: {
            select: {
              code: true,
              name: true,
            },
          },
          ServiceVariation: {
            select: {
              variationCode: true,
              name: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.vendedPin.count({ where }),
    ]);

    return {
      sales: sales.map((sale) => ({
        id: sale.id,
        reference: sale.reference,
        service: sale.ServiceProduct.name,
        variation: sale.ServiceVariation.name,
        amount: sale.amount,
        status: sale.status,
        customerPhone: sale.customerPhone,
        customerEmail: sale.customerEmail,
        createdAt: sale.createdAt,
      })),
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get agent analytics
   */
  async getAgentAnalytics(agentId: string, period: 'day' | 'week' | 'month' | 'year' = 'month') {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'day':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    // Get sales count and commission for period
    const [salesCount, commissionSum] = await Promise.all([
      this.prisma.vendedPin.count({
        where: {
          agentId,
          createdAt: {
            gte: startDate,
          },
        },
      }),
      this.prisma.agentCommission.aggregate({
        where: {
          agentId,
          createdAt: {
            gte: startDate,
          },
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    // Get sales by service
    const salesByService = await this.prisma.vendedPin.groupBy({
      by: ['serviceProductId'],
      where: {
        agentId,
        createdAt: {
          gte: startDate,
        },
      },
      _count: {
        id: true,
      },
      _sum: {
        amount: true,
      },
    });

    // Get service names
    const serviceIds = salesByService.map((s) => s.serviceProductId);
    const services = await this.prisma.serviceProduct.findMany({
      where: {
        id: {
          in: serviceIds,
        },
      },
      select: {
        id: true,
        name: true,
        code: true,
      },
    });

    const serviceMap = new Map(services.map((s) => [s.id, s]));

    const salesBreakdown = salesByService.map((s) => ({
      service: serviceMap.get(s.serviceProductId)?.name || 'Unknown',
      serviceCode: serviceMap.get(s.serviceProductId)?.code || 'UNKNOWN',
      count: s._count.id,
      totalAmount: Number(s._sum.amount || 0),
    }));

    return {
      period,
      startDate,
      endDate: now,
      totalSales: salesCount,
      totalCommission: Number(commissionSum._sum.amount || 0),
      salesByService: salesBreakdown,
    };
  }

  /**
   * Calculate commission for a sale
   */
  async calculateCommission(params: {
    agentId: string;
    serviceProductId: string;
    variationId: string;
    quantity: number;
    sellingPrice: number;
    aggregatorPrice: number;
  }) {
    const { agentId, serviceProductId, variationId, quantity, sellingPrice, aggregatorPrice } = params;

    // Get agent profile
    const agent = await this.prisma.agentProfile.findUnique({
      where: { userId: agentId },
      select: {
        status: true,
        customCommissionRate: true,
      },
    });

    if (!agent || agent.status !== AgentStatus.APPROVED) {
      return {
        agentShare: 0,
        systemShare: 0,
        totalProfit: 0,
        commissionRate: 0,
      };
    }

    // Get variation
    const variation = await this.prisma.serviceVariation.findUnique({
      where: { id: variationId },
      select: {
        commissionType: true,
        commissionValue: true,
        agentCommissionRate: true,
      },
    });

    if (!variation) {
      return {
        agentShare: 0,
        systemShare: 0,
        totalProfit: 0,
        commissionRate: 0,
      };
    }

    // Get service product
    const product = await this.prisma.serviceProduct.findUnique({
      where: { id: serviceProductId },
      select: {
        defaultCommissionType: true,
        defaultCommissionValue: true,
        defaultAgentCommissionRate: true,
      },
    });

    // Calculate profit
    const profitPerUnit = sellingPrice - aggregatorPrice;
    const totalProfit = profitPerUnit * quantity;

    if (totalProfit <= 0) {
      return {
        agentShare: 0,
        systemShare: 0,
        totalProfit: 0,
        commissionRate: 0,
      };
    }

    // Determine commission type and value
    const commissionType = variation.commissionType || product?.defaultCommissionType || 'PERCENTAGE';
    // NEW (handles 0 correctly):
    let commissionValue: number;
    if (variation.commissionValue !== null && variation.commissionValue !== undefined) {
      commissionValue = Number(variation.commissionValue);
    } else if (product?.defaultCommissionValue !== null && product?.defaultCommissionValue !== undefined) {
      commissionValue = Number(product.defaultCommissionValue);
    } else {
      commissionValue = 100; // Default: 100% of profit goes to commission pool
    }
    // Calculate total commission
    let totalCommission: number;
    if (commissionType === 'PERCENTAGE') {
      totalCommission = (totalProfit * commissionValue) / 100;
    } else {
      // FLAT
      totalCommission = commissionValue * quantity;
    }

    // Determine agent commission rate (hierarchy)
    let agentRate: number;
    if (agent.customCommissionRate !== null && agent.customCommissionRate !== undefined) {
      agentRate = Number(agent.customCommissionRate);
    } else if (variation.agentCommissionRate !== null && variation.agentCommissionRate !== undefined) {
      agentRate = Number(variation.agentCommissionRate);
    } else if (product?.defaultAgentCommissionRate !== null && product?.defaultAgentCommissionRate !== undefined) {
      agentRate = Number(product.defaultAgentCommissionRate);
    } else {
      agentRate = 33; // System default
    }

    // Calculate shares
    const agentShare = (totalCommission * agentRate) / 100;
    const systemShare = totalCommission - agentShare;

    return {
      agentShare: Math.round(agentShare * 100) / 100, // Round to 2 decimals
      systemShare: Math.round(systemShare * 100) / 100,
      totalProfit: Math.round(totalProfit * 100) / 100,
      commissionRate: agentRate,
      totalCommission: Math.round(totalCommission * 100) / 100,
    };
  }

  /**
   * Get commission breakdown for display
   */
  async getCommissionBreakdown(agentId: string, reference: string) {
    const commission = await this.prisma.agentCommission.findFirst({
      where: {
        agentId,
        reference,
      },
      include: {
        agent: {
          select: {
            customCommissionRate: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!commission) {
      return null;
    }

    return {
      reference: commission.reference,
      service: commission.service,
      amount: Number(commission.amount),
      date: commission.createdAt,
      agent: {
        name: `${commission.agent.user.firstName} ${commission.agent.user.lastName}`,
        email: commission.agent.user.email,
        commissionRate: Number(commission.agent.customCommissionRate || 33),
      },
      metadata: commission.metadata,
    };
  }

  /**
   * Get top performing agents (Admin)
   */
  async getTopAgents(limit: number = 10, period?: 'month' | 'year') {
    let startDate: Date | undefined;

    if (period === 'month') {
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === 'year') {
      const now = new Date();
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const where: any = {};
    if (startDate) {
      where.createdAt = { gte: startDate };
    }

    // Get agents with highest commission
    const topAgents = await this.prisma.agentCommission.groupBy({
      by: ['agentId'],
      where,
      _sum: {
        amount: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          amount: 'desc',
        },
      },
      take: limit,
    });

    // Get agent details
    const agentIds = topAgents.map((a) => a.agentId);
    const agents = await this.prisma.agentProfile.findMany({
      where: {
        userId: {
          in: agentIds,
        },
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    const agentMap = new Map(agents.map((a) => [a.userId, a]));

    return topAgents.map((top) => {
      const agent = agentMap.get(top.agentId);
      return {
        agentId: top.agentId,
        name: agent ? `${agent.user.firstName} ${agent.user.lastName}` : 'Unknown',
        email: agent?.user.email,
        totalCommission: Number(top._sum.amount || 0),
        totalSales: top._count.id,
        status: agent?.status,
      };
    });
  }
}