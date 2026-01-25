import {
  Controller,
  Post,
  Patch,
  Get,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  UseGuards,
} from '@nestjs/common'
import { ServiceProductsService } from './service-products.service'
import { CreateServiceProductDto } from './dto/create-service-product.dto'
import { UpdateServiceProductDto } from './dto/update-service-product.dto'
import { CreateServiceVariationDto } from './dto/create-service-variation.dto'
import { UpdateServiceVariationDto } from './dto/update-service-variation.dto'
import { BulkPriceUpdateDto } from './dto/bulk-price-update.dto'
import { AggregatorType } from '@prisma/client'
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard'
import { Prisma } from '@prisma/client'
import { PrismaService } from 'src/prisma/prisma.service'

@UseGuards(JwtAuthGuard)
@Controller('service-products')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class ServiceProductsController {
  constructor(
    private readonly service: ServiceProductsService,
    private prisma: PrismaService,
  ) { }

  /* =========================
     PRODUCTS CRUD
  ========================== */

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateServiceProductDto) {
    return this.service.createProduct(dto)
  }

  @Get()
  getAll() {
    return this.service.getAllProducts()
  }

  @Get('summary')
  getSummary() {
    return this.service.getProductsSummary()
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.getProduct(id)
  }

  @Get(':id/analytics')
  getAnalytics(
    @Param('id') id: string,
    @Query('days') days?: string,
  ) {
    const daysNumber = days ? parseInt(days, 10) : 30
    return this.service.getProductAnalytics(id, daysNumber)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateServiceProductDto,
  ) {
    return this.service.updateProduct(id, dto)
  }

  @Patch(':id/toggle')
  toggleProduct(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.service.toggleProduct(id, isActive)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteProduct(@Param('id') id: string) {
    return this.service.deleteProduct(id)
  }

  /* =========================
     VARIATIONS CRUD
  ========================== */

  @Post(':id/variations')
  @HttpCode(HttpStatus.CREATED)
  addVariation(
    @Param('id') productId: string,
    @Body() dto: CreateServiceVariationDto,
  ) {
    return this.service.addVariation(productId, dto)
  }

  @Patch('variations/:id')
  updateVariation(
    @Param('id') id: string,
    @Body() dto: UpdateServiceVariationDto,
  ) {
    return this.service.updateVariation(id, dto)
  }

  @Patch('variations/:id/toggle')
  toggleVariation(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.service.toggleVariation(id, isActive)
  }

  @Delete('variations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteVariation(@Param('id') id: string) {
    return this.service.deleteVariation(id)
  }

  /* =========================
     BULK OPERATIONS
  ========================== */

  @Post(':id/bulk-price')
  bulkUpdatePrices(
    @Param('id') productId: string,
    @Body() dto: BulkPriceUpdateDto,
  ) {
    return this.service.bulkUpdateSellingPrices(productId, dto)
  }

  /* =========================
     AGGREGATOR SYNC
  ========================== */

  @Post(':code/sync')
  syncPrices(@Param('code') code: string) {
    return this.service.syncAggregatorPrices(code, AggregatorType.VTPASS)
  }

  @Post(':code/sync/:aggregator')
  syncWithAggregator(
    @Param('code') code: string,
    @Param('aggregator') aggregator: AggregatorType,
  ) {
    return this.service.syncAggregatorPrices(code, aggregator)
  }


  /* =========================
   COMMISSION MANAGEMENT
========================== */

@Patch('variations/:id/commission')
async updateVariationCommission(
  @Param('id') id: string,
  @Body() dto: {
    commissionType?: 'FLAT' | 'PERCENTAGE'
    commissionValue?: number
    agentCommissionRate?: number
  },
) {
  return this.prisma.serviceVariation.update({
    where: { id },
    data: {
      commissionType: dto.commissionType,
      commissionValue: dto.commissionValue,
      agentCommissionRate: dto.agentCommissionRate,
    },
  })
}

@Patch(':id/default-commission')
async updateProductDefaultCommission(
  @Param('id') id: string,
  @Body() dto: {
    defaultCommissionType?: 'FLAT' | 'PERCENTAGE'
    defaultCommissionValue?: number
    defaultAgentCommissionRate?: number
  },
) {
  return this.prisma.serviceProduct.update({
    where: { id },
    data: {
      defaultCommissionType: dto.defaultCommissionType,
      defaultCommissionValue: dto.defaultCommissionValue,
      defaultAgentCommissionRate: dto.defaultAgentCommissionRate,
    },
  })
}


// Add this endpoint to your ServiceProductsController (Document 2)
// Add it in the COMMISSION MANAGEMENT section:

// ✅ ADD THIS NEW ENDPOINT - One-time setup for existing data
@Post('setup-default-commissions')
@HttpCode(HttpStatus.OK)
async setupDefaultCommissions() {
  return this.service.setDefaultCommissions()
}


// ## 📊 Commission Examples

// ### **Example 1: Percentage Commission (Current)**

// Service: JAMB UTME (with mock)
// Selling Price: ₦8,000
// Aggregator Price: ₦7,700
// Profit: ₦300

// Commission Type: PERCENTAGE
// Commission Value: 100% (take all profit)
// Agent Rate: 33%

// Result:
// - Total Commission: ₦300 (100% of ₦300)
// - Agent gets: ₦99 (33% of ₦300)
// - System gets: ₦201 (67% of ₦300)
// ```


// ### **Example 2: Flat Commission**
// Service: WAEC Result Checker
// Selling Price: ₦3,000
// Aggregator Price: ₦2,500
// Profit: ₦500

// Commission Type: FLAT
// Commission Value: ₦200 (fixed amount)
// Agent Rate: 40%

// Result:
// - Total Commission: ₦200 (fixed)
// - Agent gets: ₦80 (40% of ₦200)
// - System gets: ₦120 (60% of ₦200)
// - Remaining ₦300 stays as pure profit
// ```

// ---

// ### **Example 3: Custom Agent Rate**
// ```
// Agent: Premium agent with customCommissionRate = 50%
// Service: NECO Result Checker
// Profit: ₦400

// Commission Type: PERCENTAGE
// Commission Value: 100%
// Agent Custom Rate: 50% (overrides default 33%)

// Result:
// - Total Commission: ₦400
// - Agent gets: ₦200 (50% - custom rate)
// - System gets: ₦200 (50%)
}