import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger
} from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateServiceProductDto } from './dto/create-service-product.dto'
import { UpdateServiceProductDto } from './dto/update-service-product.dto'
import { CreateServiceVariationDto } from './dto/create-service-variation.dto'
import { UpdateServiceVariationDto } from './dto/update-service-variation.dto'
import { BulkPriceUpdateDto } from './dto/bulk-price-update.dto'
import { VTPassSyncService } from '../aggregators/vtpass/vtpass-sync.service'
import { AggregatorType } from '@prisma/client'

@Injectable()
export class ServiceProductsService {
  private readonly logger = new Logger(ServiceProductsService.name)

  constructor(
    private prisma: PrismaService,
    private vtpassSyncService: VTPassSyncService,
  ) { }

  /* =========================
     SERVICE PRODUCTS
  ========================== */

  async createProduct(dto: CreateServiceProductDto) {
    // Check if code already exists
    const existing = await this.prisma.serviceProduct.findUnique({
      where: { code: dto.code.toUpperCase() }
    })

    if (existing) {
      throw new BadRequestException(`Service product with code ${dto.code} already exists`)
    }

    return this.prisma.serviceProduct.create({
      data: {
        code: dto.code.toUpperCase(),
        name: dto.name,
        description: dto.description,
        activeAggregator: dto.activeAggregator,
        isActive: true,
        // ✅ SET DEFAULT COMMISSION VALUES
        defaultCommissionType: 'PERCENTAGE',
        defaultCommissionValue: 100,
        defaultAgentCommissionRate: 33,
      },
    })
  }

  async updateProduct(id: string, dto: UpdateServiceProductDto) {
    // Check if product exists
    const product = await this.prisma.serviceProduct.findUnique({
      where: { id },
      include: {
        variations: {
          where: { isActive: true },
        },
      },
    })

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    // Warn if switching aggregator with active variations
    if (dto.activeAggregator && dto.activeAggregator !== product.activeAggregator) {
      if (product.variations.length > 0) {
        this.logger.warn(
          `Switching aggregator for ${product.code} from ${product.activeAggregator} to ${dto.activeAggregator} with ${product.variations.length} active variations`
        )
      }
    }

    return this.prisma.serviceProduct.update({
      where: { id },
      data: dto,
    })
  }

  async toggleProduct(id: string, isActive: boolean) {
    const product = await this.prisma.serviceProduct.findUnique({
      where: { id },
    })

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    // Deactivate all variations when product is deactivated
    const updateData: any = { isActive }
    if (!isActive) {
      updateData.variations = {
        updateMany: {
          where: { isActive: true },
          data: { isActive: false }
        }
      }
    }

    return this.prisma.serviceProduct.update({
      where: { id },
      data: updateData,
    })
  }

  getAllProducts() {
    return this.prisma.serviceProduct.findMany({
      include: {
        variations: {
          orderBy: { name: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  getProduct(id: string) {
    return this.prisma.serviceProduct.findUnique({
      where: { id },
      include: {
        variations: {
          orderBy: { name: 'asc' }
        }
      },
    })
  }

  async deleteProduct(id: string) {
    const product = await this.prisma.serviceProduct.findUnique({
      where: { id },
      include: {
        variations: true,
        vendedPins: true,
      },
    })

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    // Check if product has any sales history
    if (product.vendedPins.length > 0) {
      throw new BadRequestException(
        'Cannot delete service product with sales history. Consider deactivating instead.'
      )
    }

    // Delete variations first (cascade)
    if (product.variations.length > 0) {
      await this.prisma.serviceVariation.deleteMany({
        where: { serviceProductId: id }
      })
    }

    // Delete product
    return this.prisma.serviceProduct.delete({
      where: { id },
    })
  }

  /* =========================
     SERVICE VARIATIONS
  ========================== */

  async addVariation(productId: string, dto: CreateServiceVariationDto) {
    const product = await this.prisma.serviceProduct.findUnique({
      where: { id: productId },
    })

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    // Check if variation code already exists for this product
    const existing = await this.prisma.serviceVariation.findFirst({
      where: {
        serviceProductId: productId,
        variationCode: dto.variationCode,
      },
    })

    if (existing) {
      throw new BadRequestException(
        `Variation with code ${dto.variationCode} already exists for this product`
      )
    }

    return this.prisma.serviceVariation.create({
      data: {
        serviceProductId: productId,
        variationCode: dto.variationCode,
        name: dto.name,
        aggregatorPrice: dto.aggregatorPrice,
        sellingPrice: dto.sellingPrice,
        fixedPrice: dto.fixedPrice,
        isActive: true,
        // ✅ INHERIT DEFAULT COMMISSION VALUES FROM PRODUCT
        commissionType: product.defaultCommissionType || 'PERCENTAGE',
        commissionValue: product.defaultCommissionValue || 100,
        agentCommissionRate: product.defaultAgentCommissionRate || 33,
      },
    })
  }

  // ✅ ADD THIS NEW METHOD to update existing products without defaults
  async setDefaultCommissions() {
    // Update all products - simpler approach: just update all
    const productsUpdated = await this.prisma.serviceProduct.updateMany({
      data: {
        defaultCommissionType: 'PERCENTAGE',
        defaultCommissionValue: 100,
        defaultAgentCommissionRate: 33,
      },
    })

    // Update all variations - simpler approach: just update all
    const variationsUpdated = await this.prisma.serviceVariation.updateMany({
      data: {
        commissionType: 'PERCENTAGE',
        commissionValue: 100,
        agentCommissionRate: 33,
      },
    })

    return {
      success: true,
      message: `Updated ${productsUpdated.count} products and ${variationsUpdated.count} variations with default commissions`,
    }
  }

  async updateVariation(id: string, dto: UpdateServiceVariationDto) {
    const variation = await this.prisma.serviceVariation.findUnique({
      where: { id },
    })

    if (!variation) {
      throw new NotFoundException('Service variation not found')
    }

    return this.prisma.serviceVariation.update({
      where: { id },
      data: dto,
    })
  }

  async toggleVariation(id: string, isActive: boolean) {
    const variation = await this.prisma.serviceVariation.findUnique({
      where: { id },
      include: {
        ServiceProduct: true,
      },
    })

    if (!variation) {
      throw new NotFoundException('Service variation not found')
    }

    // If activating, ensure parent product is active
    if (isActive && !variation.ServiceProduct.isActive) {
      throw new BadRequestException(
        'Cannot activate variation while parent product is deactivated'
      )
    }

    return this.prisma.serviceVariation.update({
      where: { id },
      data: { isActive },
    })
  }

  async deleteVariation(id: string) {
    const variation = await this.prisma.serviceVariation.findUnique({
      where: { id },
      include: {
        vendedPins: true,
      },
    })

    if (!variation) {
      throw new NotFoundException('Service variation not found')
    }

    // Check if variation has any sales history
    if (variation.vendedPins.length > 0) {
      throw new BadRequestException(
        'Cannot delete variation with sales history. Consider deactivating instead.'
      )
    }

    return this.prisma.serviceVariation.delete({
      where: { id },
    })
  }

  /* =========================
     BULK OPERATIONS
  ========================== */

  async bulkUpdateSellingPrices(productId: string, dto: BulkPriceUpdateDto) {
    const product = await this.prisma.serviceProduct.findUnique({
      where: { id: productId },
      include: {
        variations: {
          where: { isActive: true },
        },
      },
    })

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    if (product.variations.length === 0) {
      throw new BadRequestException('No active variations found for this product')
    }

    const factor = dto.isIncrease
      ? (1 + dto.percentage / 100)
      : (1 - dto.percentage / 100)

    // Update all active variations
    const updatePromises = product.variations.map(variation =>
      this.prisma.serviceVariation.update({
        where: { id: variation.id },
        data: {
          sellingPrice: variation.sellingPrice.times(factor),
        },
      })
    )

    await Promise.all(updatePromises)

    return {
      success: true,
      message: `Updated ${product.variations.length} variation(s)`,
      productCode: product.code,
      percentageChange: dto.isIncrease ? `+${dto.percentage}%` : `-${dto.percentage}%`,
    }
  }

  /* =========================
     AGGREGATOR SYNC
  ========================== */

  async syncAggregatorPrices(serviceCode: string, aggregator: AggregatorType) {
    const product = await this.prisma.serviceProduct.findUnique({
      where: { code: serviceCode.toUpperCase() },
      include: { variations: true },
    })

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    if (product.activeAggregator !== aggregator) {
      throw new BadRequestException(
        `Product is configured for ${product.activeAggregator}, not ${aggregator}`
      )
    }

    let variationsFromAggregator
    switch (aggregator) {
      case AggregatorType.VTPASS:
        variationsFromAggregator =
          await this.vtpassSyncService.getServiceVariations(product.code)
        break
      default:
        throw new BadRequestException('Aggregator not supported for sync')
    }

    const results = {
      created: 0,
      updated: 0,
      skipped: 0,
      variations: [] as any[],
    }

    for (const remote of variationsFromAggregator) {
      const local = product.variations.find(
        v => v.variationCode === remote.variationCode,
      )

      if (!local) {
        // Auto-create new variation (admin can adjust selling price later)
        await this.prisma.serviceVariation.create({
          data: {
            serviceProductId: product.id,
            variationCode: remote.variationCode,
            name: remote.name,
            aggregatorPrice: remote.price,
            sellingPrice: remote.price, // Same as cost initially
            fixedPrice: remote.fixedPrice,
            isActive: false, // Inactive by default, admin must review
          },
        })
        results.created++
        results.variations.push({
          action: 'created',
          variationCode: remote.variationCode,
          name: remote.name,
          price: remote.price,
        })
      } else {
        // Only update aggregatorPrice if changed
        if (local.aggregatorPrice.toNumber() !== remote.price) {
          await this.prisma.serviceVariation.update({
            where: { id: local.id },
            data: {
              aggregatorPrice: remote.price,
              fixedPrice: remote.fixedPrice,
            },
          })
          results.updated++
          results.variations.push({
            action: 'updated',
            variationCode: remote.variationCode,
            name: remote.name,
            oldPrice: local.aggregatorPrice.toNumber(),
            newPrice: remote.price,
          })
        } else {
          results.skipped++
        }
      }
    }

    return {
      success: true,
      summary: results,
      product: {
        code: product.code,
        name: product.name,
        aggregator: product.activeAggregator,
      },
    }
  }

  /* =========================
     ANALYTICS & REPORTS
  ========================== */

  async getProductAnalytics(productId: string, days: number = 30) {
    const [product, variations, sales] = await Promise.all([
      this.prisma.serviceProduct.findUnique({
        where: { id: productId }
      }),
      this.prisma.serviceVariation.findMany({
        where: { serviceProductId: productId },
      }),
      this.prisma.vendedPin.groupBy({
        by: ['serviceVariationId'],
        where: {
          serviceProductId: productId,
          createdAt: {
            gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000)
          },
        },
        _count: { id: true },
        _sum: { amount: true, costPrice: true },
      }),
    ])

    if (!product) {
      throw new NotFoundException('Service product not found')
    }

    const variationsWithSales = variations.map(v => {
      const sale = sales.find(s => s.serviceVariationId === v.id)
      const revenue = sale?._sum.amount?.toNumber() || 0
      const cost = sale?._sum.costPrice?.toNumber() || 0

      return {
        id: v.id,
        variationCode: v.variationCode,
        name: v.name,
        isActive: v.isActive,
        sellingPrice: v.sellingPrice.toNumber(),
        aggregatorPrice: v.aggregatorPrice.toNumber(),
        salesCount: sale?._count.id || 0,
        revenue,
        cost,
        profit: revenue - cost,
        margin: revenue > 0 ? ((revenue - cost) / revenue) * 100 : 0,
      }
    })

    const totalSales = variationsWithSales.reduce((sum, v) => sum + v.salesCount, 0)
    const totalRevenue = variationsWithSales.reduce((sum, v) => sum + v.revenue, 0)
    const totalCost = variationsWithSales.reduce((sum, v) => sum + v.cost, 0)
    const totalProfit = totalRevenue - totalCost

    return {
      product: {
        id: product.id,
        code: product.code,
        name: product.name,
        isActive: product.isActive,
        aggregator: product.activeAggregator,
      },
      period: `${days} days`,
      summary: {
        totalSales,
        totalRevenue,
        totalCost,
        totalProfit,
        averageMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
        variationsCount: variations.length,
        activeVariations: variations.filter(v => v.isActive).length,
      },
      variations: variationsWithSales,
    }
  }

  async getProductsSummary() {
    const [products, totalSales, activeProducts] = await Promise.all([
      this.prisma.serviceProduct.findMany({
        include: {
          _count: {
            select: {
              variations: true,
              vendedPins: true,
            },
          },
        },
      }),
      this.prisma.vendedPin.aggregate({
        _sum: {
          amount: true,
          costPrice: true,
        },
      }),
      this.prisma.serviceProduct.count({
        where: { isActive: true },
      }),
    ])

    const totalRevenue = totalSales._sum.amount?.toNumber() || 0
    const totalCost = totalSales._sum.costPrice?.toNumber() || 0

    return {
      summary: {
        totalProducts: products.length,
        activeProducts,
        totalRevenue,
        totalCost,
        totalProfit: totalRevenue - totalCost,
        totalVariations: products.reduce((sum, p) => sum + p._count.variations, 0),
        totalTransactions: products.reduce((sum, p) => sum + p._count.vendedPins, 0),
      },
      products: products.map(p => ({
        id: p.id,
        code: p.code,
        name: p.name,
        isActive: p.isActive,
        aggregator: p.activeAggregator,
        variationsCount: p._count.variations,
        transactionsCount: p._count.vendedPins,
      })),
    }
  }

}