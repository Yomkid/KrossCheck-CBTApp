import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  BadRequestException,
  Logger,
  ForbiddenException,
} from '@nestjs/common'
import { ServicesService } from './services.service'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { PurchaseServiceDto } from './dto/purchase-service.dto'
import { GuestPurchaseDto } from './dto/guest-purchase.dto'
import { VerifyProfileDto } from './dto/verify-profile.dto';
import { PrismaService } from 'src/prisma/prisma.service'

@Controller('services')
@UsePipes(new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: false,
  transform: true,
}))
export class ServicesController {
  private readonly logger = new Logger(ServicesService.name)
  constructor(
    private readonly servicesService: ServicesService,
    private prisma: PrismaService,
  ) { }

  /* =========================
     PUBLIC ENDPOINTS
  ========================== */

  /* =========================
     GET AVAILABLE SERVICES
  ========================== */
  @Get()
  async getAvailableServices() {
    return this.servicesService.getAvailableServices()
  }

  // @Get()
  // async getAvailableServicesForUsers() {
  //   return this.servicesService.getAvailableServicesForUsers()
  // }


  /* =========================
     GET SERVICE DETAILS
  ========================== */
  @Get(':code/details')
  async getServiceDetails(
    @Param('code') code: string,
    @Query('variationCode') variationCode?: string,
  ) {
    return this.servicesService.getServiceDetails(code, variationCode)
  }



  /**
   * Verify JAMB Profile before purchase
   */
  @Post('verify-profile')
  @HttpCode(HttpStatus.OK)
  async verifyProfile(@Body() dto: VerifyProfileDto) {
    return this.servicesService.verifyProfile(dto)
  }

  /* =========================
     AUTHENTICATED USER ENDPOINTS
  ========================== */
  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async purchaseService(
    @Request() req,
    @Body() dto: PurchaseServiceDto,
  ) {
    this.logger.debug('DTO received:', JSON.stringify(dto, null, 2)) // ✅ Add this

    return this.servicesService.purchaseService({
      userId: req.user.id,
      service: dto.service,
      variationCode: dto.variationCode,
      phone: dto.phone,
      profileId: dto.profileId, // ✅ Make sure this is here
      payWithWallet: dto.payWithWallet ?? true,
      email: dto.email,
      quantity: dto.quantity, // ✅ Pass quantity
      agentId: dto.agentId,
    })
  }


  /* =========================
     GET MY PURCHASES
  ========================== */
  @Get('my-purchases')
  @UseGuards(JwtAuthGuard)
  async getMyPurchases(@Request() req) {
    return this.servicesService.getVendedPins(req.user.id)
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  async getServiceHistory(
    @Request() req,
    @Query('service') service?: string,
  ) {
    return this.servicesService.getServiceHistory(req.user.id, service)
  }

  /* =========================
    GET PIN BY REFERENCE
 ========================== */
  @Get('pin/:reference')
  @UseGuards(JwtAuthGuard)
  async getPinByReference(
    @Request() req,
    @Param('reference') reference: string,
  ) {
    const pin = await this.servicesService.getVendedPinByReference(reference)

    // Security: User can only view their own pins
    if (!pin) {
      throw new BadRequestException('PIN not found')
    }

    if (pin.userId !== req.user.id) {
      throw new BadRequestException('Unauthorized to view this PIN')
    }

    // Decrypt PIN for display
    return {
      ...pin,
      pin: pin.pin ? this.servicesService.decryptPin(pin.pin) : null,
    }
  }


  /* =========================
   GET PUBLIC RECEIPT (No Auth Required - For Guests & Email Links)
========================== */
  @Get('receipt/public/:reference')
  @HttpCode(HttpStatus.OK)
  async getPublicReceipt(@Param('reference') reference: string) {
    try {
      const pin = await this.servicesService.getVendedPinByReference(reference);

      if (!pin) {
        throw new BadRequestException('Purchase not found');
      }

      // ✅ Return LIMITED data for public view (no sensitive system info)
      return {
        reference: pin.reference,
        service: pin.ServiceProduct.code,
        serviceName: pin.ServiceProduct.name,
        variation: pin.ServiceVariation.variationCode,
        variationName: pin.ServiceVariation.name,
        amount: pin.amount,
        quantity: 1, // ✅ You can add quantity field to VendedPin schema later
        status: pin.status,
        createdAt: pin.createdAt,

        // Customer info (what they provided during purchase)
        customerName: pin.customerName,
        phone: pin.customerPhone,
        email: pin.customerEmail,
        profileCode: pin.profileCode,

        // ✅ PIN & Serial ONLY if purchase is successful
        pin: pin.status === 'VENDED' ? this.servicesService.decryptPin(pin.pin) : null,
        serialNumber: pin.status === 'VENDED' ? pin.serialNumber : null,

        // Additional useful info
        aggregatorReference: pin.aggregatorReference,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch public receipt: ${error.message}`);
      throw error;
    }
  }

  /* =========================
     GUEST ENDPOINTS
  ========================== */

  @Post('guest/purchase')
  @HttpCode(HttpStatus.OK)
  async guestPurchase(@Body() dto: GuestPurchaseDto) {
    // ✅ FIX: Pass ALL fields from DTO
    return this.servicesService.purchaseService({
      userId: undefined, // Guest has no userId
      service: dto.service,
      variationCode: dto.variationCode,
      phone: dto.phone,
      email: dto.email,
      profileId: dto.profileId, // ✅ CRITICAL: Pass profileId
      payWithWallet: dto.payWithWallet,
      agentId: undefined, // Guests can't be agents
      quantity: dto.quantity, // ✅ Pass quantity
    })
  }


  /* =========================
     AGENT ENDPOINTS
  ========================== */

  @Post('agent/purchase')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async agentPurchase(
    @Request() req,
    @Body() dto: PurchaseServiceDto,
  ) {
    // Verify user is an approved agent
    const agent = await this.servicesService['prisma'].agentProfile.findUnique({
      where: { userId: req.user.id },
    })

    if (!agent || agent.status !== 'APPROVED') {
      throw new BadRequestException('Only approved agents can make agent purchases')
    }

    return this.servicesService.purchaseService({
      userId: req.user.id,
      service: dto.service,
      variationCode: dto.variationCode,
      // phone: dto.customerPhone || dto.phone,
      phone: dto.phone,
      payWithWallet: dto.payWithWallet ?? true,
      agentId: req.user.id,
      email: dto.email,
      profileId: dto.profileId, // ✅ Make sure this is here
      quantity: dto.quantity, // ✅ Pass quantity
    })
  }


  // services.controller.ts
  @Get('check-profile/:profileId')
  async checkProfileUsage(@Param('profileId') profileId: string) {
    const usage = await this.servicesService['prisma'].vendedPin.findFirst({
      where: {
        profileCode: profileId,
        ServiceProduct: { code: 'JAMB' },
        status: {
          in: ['VENDED', 'PAID'],
        },
      },
      select: {
        reference: true,
        createdAt: true,
        ServiceVariation: { select: { name: true } },
      },
    })

    return {
      used: !!usage,
      message: usage
        ? `This Profile ID was used on ${usage.createdAt.toLocaleDateString()} for ${usage.ServiceVariation.name}`
        : 'Profile ID not found in our records',
      canProceed: true, // ✅ Always allow - VTPASS decides
      warning: usage
        ? 'VTPASS may reject this purchase if the Profile ID has already been used for this exam type'
        : null,
    }
  }

  // Frontend can call this to show a warning modal:
  // ⚠️ Warning
  // This Profile ID was previously used to purchase JAMB UTME PIN on Dec 15, 2024.

  // VTPASS may reject this purchase if the Profile ID is already linked to a PIN.

  // [Cancel][Proceed Anyway]

  /* =========================
    PAYMENT CALLBACK (redirect from Paystack)
 ========================== */
  @Get('payment-callback')
  async paymentCallback(@Query('reference') reference: string) {
    if (!reference) {
      throw new BadRequestException('Payment reference is required')
    }

    // Check if payment was successful
    const vendedPin = await this.servicesService.getVendedPinByReference(reference)

    if (vendedPin) {
      // Payment successful, PIN generated
      return {
        success: true,
        status: 'completed',
        reference,
        service: vendedPin.ServiceProduct.name,
        variation: vendedPin.ServiceVariation.name,
        message: 'Payment successful! Your PIN has been generated.',
      }
    }

    // Payment pending (webhook not yet processed)
    return {
      success: false,
      status: 'pending',
      reference,
      message: 'Payment received. Your PIN is being generated...',
    }
  }


  /* =========================
     CHECK PAYMENT STATUS (for card payments)
  ========================== */
  @Get('payment-status/:reference')
  @UseGuards(JwtAuthGuard)
  async checkPaymentStatus(
    @Param('reference') reference: string,
    @Request() req,
  ) {
    const vendedPin = await this.servicesService.getVendedPinByReference(reference)

    if (!vendedPin) {
      return {
        status: 'pending',
        message: 'Processing your payment...',
      }
    }

    // Security: Check ownership
    if (vendedPin.userId && vendedPin.userId !== req.user.id) {
      throw new ForbiddenException('Unauthorized')
    }

    return {
      status: 'completed',
      reference: vendedPin.reference,
      pin: this.servicesService.decryptPin(vendedPin.pin),
      serial: vendedPin.serialNumber,
      service: vendedPin.ServiceProduct.name,
      variation: vendedPin.ServiceVariation.name,
    }
  }

  // src/multiservice/services.controller.ts

  @Post('admin/retry-failed-purchase/:reference')
  @UseGuards(JwtAuthGuard) // ✅ Only admins
  async retryFailedPurchase(@Param('reference') reference: string) {
    return this.servicesService.retryFailedPurchase(reference)
  }

  @Get('admin/failed-purchases')
  @UseGuards(JwtAuthGuard)
  async getFailedPurchases(@Query('resolved') resolved?: string) {
    return this.servicesService.getFailedPurchases(resolved === 'true')
  }

  // src/multiservice/services.controller.ts

  @Get('admin/purchase-health')
  @UseGuards(JwtAuthGuard)
  async getPurchaseHealth() {
    const [
      totalFailed,
      unresolved,
      retryable,
      todayFailed,
    ] = await Promise.all([
      this.prisma.failedPurchase.count(),
      this.prisma.failedPurchase.count({ where: { resolved: false } }),
      this.prisma.failedPurchase.count({ where: { resolved: false, canRetry: true } }),
      this.prisma.failedPurchase.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ])

    return {
      totalFailed,
      unresolved,
      retryable,
      todayFailed,
      requiresAttention: unresolved > 0,
    }
  }
}