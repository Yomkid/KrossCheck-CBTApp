import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import {
  TransactionCategory,
  AgentStatus,
  TransactionStatus,
} from '@prisma/client';
import * as crypto from 'crypto';
import { AggregatorRegistry } from '../aggregators/aggregator.registry';
import { PaystackService } from '../wallet/payment-gateways/paystack.service';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class ServicesService {
  private readonly logger = new Logger(ServicesService.name);

  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
    private aggregatorRegistry: AggregatorRegistry,
    private paystackService: PaystackService,
    private mailService: MailService,
  ) { }

  /* =========================
    PURCHASE SERVICE (CORE)
 ========================== */
  async purchaseService(params: {
    userId?: string;
    service: string;
    variationCode: string;
    phone: string;
    email?: string;
    profileId?: string;
    customerName?: string;
    payWithWallet?: boolean;
    agentId?: string;
  }) {
    const {
      userId,
      service,
      variationCode,
      phone,
      email,
      profileId,
      customerName,
      payWithWallet,
      agentId,
    } = params;

    this.logger.debug('Purchase params received:', JSON.stringify(params, null, 2));

    /* 1️⃣ Load variation + product */
    const variation = await this.prisma.serviceVariation.findFirst({
      where: {
        variationCode,
        isActive: true,
        ServiceProduct: {
          code: service.toUpperCase(),
          isActive: true,
        },
      },
      include: { ServiceProduct: true },
    });

    if (!variation) {
      throw new BadRequestException('Service variation not available');
    }

    /* 2️⃣ Validate and normalize phone number */
    const normalizedPhone = this.normalizePhoneNumber(phone);

    if (!normalizedPhone) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Invalid phone number',
        details: 'Please provide a valid Nigerian phone number (e.g., 08012345678, +2348012345678)',
      });
    }

    /* 3️⃣ Validate payment method is specified */
    if (payWithWallet === undefined || payWithWallet === null) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Payment method required',
        details: 'Please specify: payWithWallet: true (for wallet) or payWithWallet: false (for card)',
      });
    }

    /* 4️⃣ Wallet payment validation - only authenticated users can use wallet */
    if (payWithWallet === true && !userId) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Login required for wallet payment',
        details: 'Please login to pay with your wallet, or use card payment instead',
      });
    }

    const reference = this.generateReference(service);

    /* 5️⃣ Validate JAMB Profile ID BEFORE PAYMENT */
    if (service.toUpperCase() === 'JAMB' && !profileId) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'JAMB Profile ID required',
        details: 'Please provide your JAMB Profile Code. You can get this from jamb.gov.ng',
      });
    }

    /* 6️⃣ Card payment - Initialize Paystack */
    if (payWithWallet === false) {
      this.logger.log(`💳 Initializing card payment${userId ? ' (user)' : ' (guest)'}`);

      // Get user email if authenticated
      let customerEmail = email;
      if (userId && !customerEmail) {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { email: true },
        });
        customerEmail = user?.email;
      }

      if (!customerEmail) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Email required for card payment',
          details: 'Please provide your email address',
        });
      }

      // ✅ Ensure profile ID is passed in metadata for JAMB
      const metadata: any = {
        type: 'pin_purchase',
        userId: userId || null,
        service: variation.ServiceProduct.code,
        variationCode: variation.variationCode,
        phone,
        email: customerEmail, // ✅ CUSTOMER email
        customerName: customerName || null,
        profileId: profileId || null,
        agentId: agentId || null,
      };

      this.logger.debug(`Paystack metadata: ${JSON.stringify(metadata)}`);

      // Initialize Paystack payment
      const paystackPayment = await this.paystackService.initializeTransaction({
        email: customerEmail,
        amount: Number(variation.sellingPrice) * 100,
        reference,
        callback_url: `${process.env.FRONTEND_URL}/services/payment-callback`,
        metadata,
      });

      return {
        requiresPayment: true,
        paymentUrl: paystackPayment.data.authorization_url,
        reference: paystackPayment.data.reference,
        accessCode: paystackPayment.data.access_code,
        message: 'Complete payment to receive your PIN',
      };
    }

    /* 7️⃣ Check if Profile ID was used before (warning only) */
    if (service.toUpperCase() === 'JAMB' && profileId) {
      const previousPurchase = await this.prisma.vendedPin.findFirst({
        where: {
          serviceProductId: variation.ServiceProduct.id,
          profileCode: profileId,
          status: {
            in: [TransactionStatus.VENDED, TransactionStatus.PAID],
          },
        },
        select: {
          reference: true,
          createdAt: true,
          ServiceVariation: { select: { name: true } },
        },
      });

      if (previousPurchase) {
        this.logger.warn(
          `⚠️ Profile ID ${profileId} was previously used for ${previousPurchase.ServiceVariation.name} on ${previousPurchase.createdAt.toLocaleDateString()}. Ref: ${previousPurchase.reference}`,
        );
      }
    }

    /* 8️⃣ Debit wallet (authenticated users only) */
    if (userId && payWithWallet) {
      this.logger.log(`💳 Processing wallet payment for user ${userId}`);

      await this.walletService.debit({
        userId,
        amount: Number(variation.sellingPrice),
        reference,
        category: TransactionCategory.PIN_PURCHASE,
        narration: `${service} - ${variation.name}${profileId ? ` (Profile: ${profileId})` : ''}`,
        meta: { service, variationCode, profileId },
      });
    }

    try {
      /* 9️⃣ Resolve aggregator provider */
      const provider = this.aggregatorRegistry.getProvider({
        aggregator: variation.ServiceProduct.activeAggregator,
        service: variation.ServiceProduct.code,
      });

      if (!provider) {
        throw new BadRequestException('Service provider not configured');
      }

      /* 🔟 Call aggregator to purchase PIN */
      this.logger.log(
        `Calling ${variation.ServiceProduct.activeAggregator} for ${service}${profileId ? ` with Profile ${profileId}` : ''}`,
      );

      const result = await provider.purchase({
        userId: userId ?? 'GUEST',
        service: variation.ServiceProduct.code,
        variationCode: variation.variationCode,
        amount: Number(variation.aggregatorPrice),
        phone: normalizedPhone,
        reference,
        profileId,
      });

      this.logger.log(`✅ Purchase successful: ${reference}`);

      /* 1️⃣1️⃣ Save to database & process commission */
      const vendedPin = await this.prisma.$transaction(
        async (tx) => {
          /* Mark wallet transaction as success */
          if (userId && payWithWallet) {
            await this.walletService.markSuccess(reference);
          }

          /* Save vended PIN */
          const pin = await tx.vendedPin.create({
            data: {
              reference,
              serviceProductId: variation.ServiceProduct.id,
              serviceVariationId: variation.id,
              aggregator: variation.ServiceProduct.activeAggregator,
              aggregatorReference: result.aggregatorReference,
              pin: this.encryptPin(result.pin),
              serialNumber: result.serial,
              profileCode: profileId,
              customerName: customerName || null, // ✅ Add this
              amount: variation.sellingPrice,
              costPrice: variation.aggregatorPrice,
              sellingPrice: variation.sellingPrice,
              userId: userId ?? null,
              agentId: agentId ?? null,
              customerEmail: email, // ✅ CUSTOMER email
              customerPhone: phone,
              status: TransactionStatus.VENDED,
            },
          });

          /* Process commission distribution */
          await this.processCommissionTx(tx, {
            userId,
            agentId,
            variation,
            reference,
          });

          return pin;
        },
        {
          timeout: 15000,
        },
      );

      /* 1️⃣2️⃣ Return success response */
      const response = {
        success: true,
        reference,
        service: variation.ServiceProduct.code,
        serviceName: variation.ServiceProduct.name,
        variation: variation.name,
        amountPaid: variation.sellingPrice,
        pin: result.pin,
        serial: result.serial,
        profileCode: profileId,
        customerName: customerName || null,
        aggregatorReference: result.aggregatorReference,
        vendedPinId: vendedPin.id,
      };

      /* 1️⃣3️⃣ CRITICAL: Send PIN email to CUSTOMER (not admin/agent) */
      setImmediate(async () => {
        try {
          await this.sendPinEmailToCustomer({
            customerEmail: email, // ✅ This is the CUSTOMER email
            userId,
            pin: result.pin,
            serial: result.serial,
            variation,
            reference,
            profileId,
            customerName,
            serviceName: variation.ServiceProduct.name,
            amount: Number(variation.sellingPrice), // ✅ Convert Decimal to number
          });
        } catch (emailError) {
          this.logger.error(
            `Failed to send PIN email for ${reference}:`,
            emailError.message,
          );
        }
      });

      return response;
    } catch (error: any) {
      this.logger.error(`❌ Purchase failed: ${error.message}`, error.stack);

      /* Refund wallet if purchase failed */
      if (userId && payWithWallet) {
        this.logger.log(`Refunding wallet for failed purchase: ${reference}`);
        await this.walletService.refund(reference);
      }

      throw new BadRequestException(
        error.message || 'Failed to process service purchase',
      );
    }
  }

  /* =========================
   SEND PIN EMAIL TO CUSTOMER
========================== */
  /* =========================
   SEND PIN EMAIL TO CUSTOMER
========================== */
  private async sendPinEmailToCustomer(params: {
    customerEmail?: string;
    userId?: string;
    pin: string;
    serial?: string;
    variation: any;
    reference: string;
    profileId?: string;
    customerName?: string;
    serviceName: string;
    amount: number | string; // ✅ Accept both number and Decimal
  }) {
    const { customerEmail, userId, pin, serial, variation, reference, profileId, customerName, serviceName } = params;
    // ✅ Convert amount to string (handle both number and Decimal)
    const amountString = typeof params.amount === 'number'
      ? params.amount.toString()
      : String(params.amount);

    // ✅ DETERMINE CUSTOMER EMAIL (Priority Order):
    // 1. Email provided in purchase request (customerEmail param)
    // 2. User's registered email (if userId exists)
    let finalCustomerEmail = customerEmail;
    let customerName = 'Valued Customer';

    if (!finalCustomerEmail && userId) {
      // Get user's email from database
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, firstName: true, lastName: true },
      });

      if (user?.email) {
        finalCustomerEmail = user.email;
        customerName = `${user.firstName} ${user.lastName || ''}`.trim() || 'Valued Customer';
      }
    }

    // ✅ VALIDATE: We must have an email to send
    if (!finalCustomerEmail) {
      this.logger.warn(`⚠️ No customer email available for PIN notification: ${reference}`);
      return;
    }

    // ✅ SEND PIN EMAIL TO CUSTOMER
    try {
      await this.mailService.sendPinNotification({
        to: finalCustomerEmail, // ✅ THIS IS CRITICAL: Send to CUSTOMER
        pin,
        serial,
        service: serviceName,
        variation: variation.name,
        reference,
        amount: amountString, // ✅ Now definitely a string
        profileCode: profileId,
        customerName,
      });

      this.logger.log(`📧 PIN notification sent to CUSTOMER: ${finalCustomerEmail}`);
    } catch (error) {
      this.logger.error(`Failed to send PIN email to ${finalCustomerEmail}:`, error.message);
    }
  }

  /* =========================
   COMMISSION PROCESSING (DYNAMIC)
========================== */
  private async processCommissionTx(
    tx: any,
    params: {
      userId?: string;
      agentId?: string;
      variation: any;
      reference: string;
    },
  ) {
    const { userId, agentId, variation, reference } = params;

    // Calculate total profit
    const totalProfit = Number(variation.sellingPrice) - Number(variation.aggregatorPrice);

    if (totalProfit <= 0) {
      this.logger.debug(`No profit to distribute (profit: ₦${totalProfit})`);
      return;
    }

    this.logger.log(`💰 Processing ₦${totalProfit} profit for ${variation.ServiceProduct.code} (Ref: ${reference})`);

    /* =========================
       SCENARIO 1: APPROVED AGENT PURCHASE
    ========================== */
    if (agentId) {
      const systemOrg = await tx.organization.findFirst({
        where: { isSystem: true },
      });

      if (!systemOrg) {
        this.logger.error('❌ System organization not found');
      } else {
        const agentMembership = await tx.membership.findFirst({
          where: {
            userId: agentId,
            orgId: systemOrg.id,
            status: 'ACTIVE',
          },
          include: {
            user: true,
            role: true,
          },
        });

        if (!agentMembership) {
          this.logger.warn(
            `⚠️ Agent ${agentId} is not a member of system organization. Full commission goes to system.`,
          );
        } else {
          const agent = await tx.agentProfile.findUnique({
            where: { userId: agentId },
          });

          if (!agent) {
            this.logger.warn(`⚠️ No agent profile found for user ${agentId}`);
          } else if (agent.status !== AgentStatus.APPROVED) {
            this.logger.warn(
              `⚠️ Agent ${agentId} is not approved (status: ${agent.status}). Full commission goes to system.`,
            );
          } else {
            // ✅ VALID AGENT - Calculate and distribute commission
            const agentCommissionRate =
              agent.customCommissionRate?.toNumber() ??
              variation.agentCommissionRate?.toNumber() ??
              33;

            let totalCommission = 0;

            if (variation.commissionType === 'FLAT') {
              totalCommission = Number(variation.commissionValue);
            } else {
              const percentage = Number(variation.commissionValue) || 100;
              totalCommission = Math.floor((totalProfit * percentage) / 100);
            }

            if (totalCommission > totalProfit) {
              totalCommission = totalProfit;
            }

            const agentShare = Math.floor((totalCommission * agentCommissionRate) / 100);
            const systemShare = totalCommission - agentShare;

            this.logger.log(
              `👤 Agent purchase (${agentMembership.user.email}): Total commission: ₦${totalCommission}, Agent gets ₦${agentShare} (${agentCommissionRate}%), System gets ₦${systemShare}`,
            );

            // Credit agent
            if (agentShare > 0) {
              await this.walletService.credit({
                userId: agentId,
                amount: agentShare,
                reference: `AGENT-COMM-${reference}`,
                category: TransactionCategory.COMMISSION,
                narration: `${variation.ServiceProduct.code} agent commission`,
                meta: {
                  originalReference: reference,
                  service: variation.ServiceProduct.code,
                  totalProfit,
                  totalCommission,
                  agentShare,
                  systemShare,
                  agentCommissionRate,
                  systemOrgValidated: true,
                },
              });

              // Record agent commission
              await tx.agentCommission.create({
                data: {
                  agentId,
                  amount: agentShare,
                  reference: `AGENT-COMM-${reference}`,
                  service: variation.ServiceProduct.code,
                },
              });

              // Send agent commission email ASYNC
              setImmediate(async () => {
                try {
                  if (agentMembership.user.email) {
                    await this.mailService.sendAgentCommissionNotification({
                      to: agentMembership.user.email,
                      agentName: `${agentMembership.user.firstName} ${agentMembership.user.lastName || ''}`.trim(),
                      amount: agentShare.toString(),
                      service: variation.ServiceProduct.name,
                      reference: `AGENT-COMM-${reference}`,
                      commissionRate: agentCommissionRate,
                      totalProfit: totalProfit.toString(),
                      customerReference: reference,
                    });
                  }
                } catch (emailError) {
                  this.logger.error(`Failed to send agent commission email:`, emailError.message);
                }
              });
            }

            // Credit system admin
            if (systemShare > 0) {
              const systemAdmin = await this.creditSystemAdmin(tx, {
                amount: systemShare,
                reference: `SYSTEM-COMM-${reference}`,
                service: variation.ServiceProduct.code,
                narration: 'System commission (agent purchase)',
                isAgentSale: true,
                agentShare: agentShare.toString(),
                totalProfit: totalProfit.toString(),
                customerReference: reference,
              });

              // Send system commission email ASYNC
              if (systemAdmin?.email) {
                setImmediate(async () => {
                  try {
                    await this.mailService.sendSystemCommissionNotification({
                      to: systemAdmin.email,
                      adminName: `${systemAdmin.firstName} ${systemAdmin.lastName || ''}`.trim(),
                      amount: systemShare.toString(),
                      service: variation.ServiceProduct.name,
                      reference: `SYSTEM-COMM-${reference}`,
                      totalProfit: totalProfit.toString(),
                      customerReference: reference,
                      isAgentSale: true,
                      agentShare: agentShare.toString(),
                    });
                  } catch (emailError) {
                    this.logger.error(`Failed to send system commission email:`, emailError.message);
                  }
                });
              }
            }

            this.logger.log(`✅ Agent + System commission credited successfully`);
            return;
          }
        }
      }
    }

    /* =========================
       SCENARIO 2: NON-AGENT PURCHASES
    ========================== */
    let totalCommission = 0;

    if (variation.commissionType === 'FLAT') {
      totalCommission = Number(variation.commissionValue);
    } else {
      const percentage = Number(variation.commissionValue) || 100;
      totalCommission = Math.floor((totalProfit * percentage) / 100);
    }

    if (totalCommission > totalProfit) {
      totalCommission = totalProfit;
    }

    this.logger.log(`🏢 Non-agent purchase: System gets 100% commission (₦${totalCommission})`);

    if (totalCommission > 0) {
      const systemAdmin = await this.creditSystemAdmin(tx, {
        amount: totalCommission,
        reference: `SYSTEM-COMM-${reference}`,
        service: variation.ServiceProduct.code,
        narration: 'System commission',
        isAgentSale: false,
        totalProfit: totalProfit.toString(),
        customerReference: reference,
      });

      // Send system commission email ASYNC
      if (systemAdmin?.email) {
        setImmediate(async () => {
          try {
            await this.mailService.sendSystemCommissionNotification({
              to: systemAdmin.email,
              adminName: `${systemAdmin.firstName} ${systemAdmin.lastName || ''}`.trim(),
              amount: totalCommission.toString(),
              service: variation.ServiceProduct.name,
              reference: `SYSTEM-COMM-${reference}`,
              totalProfit: totalProfit.toString(),
              customerReference: reference,
              isAgentSale: false,
            });
          } catch (emailError) {
            this.logger.error(`Failed to send system commission email:`, emailError.message);
          }
        });
      }
    }

    this.logger.log(`✅ System commission credited successfully`);
  }

  /* =========================
    CREDIT SYSTEM ADMIN
 ========================== */
  private async creditSystemAdmin(
    tx: any,
    params: {
      amount: number;
      reference: string;
      service: string;
      narration: string;
      isAgentSale?: boolean;
      agentShare?: string;
      totalProfit?: string;
      customerReference?: string;
    },
  ): Promise<any> {
    try {
      const SYSTEM_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@krosscheckapp.com';

      let systemAdmin = await tx.user.findUnique({
        where: { email: SYSTEM_ADMIN_EMAIL },
      });

      if (!systemAdmin) {
        this.logger.warn(`⚠️ System admin not found by email (${SYSTEM_ADMIN_EMAIL})`);

        const systemOrg = await tx.organization.findFirst({
          where: { isSystem: true },
        });

        if (systemOrg) {
          const membership = await tx.membership.findFirst({
            where: {
              orgId: systemOrg.id,
              role: {
                name: 'System Administrator',
                isSystem: true,
              },
              status: 'ACTIVE',
            },
            include: { user: true },
          });

          systemAdmin = membership?.user;
        }
      }

      if (!systemAdmin) {
        this.logger.error('❌ System admin not found');
        return null;
      }

      // Ensure wallet exists
      await this.walletService.getWallet(systemAdmin.id);

      // Credit system admin wallet
      await this.walletService.credit({
        userId: systemAdmin.id,
        amount: params.amount,
        reference: params.reference,
        category: TransactionCategory.COMMISSION,
        narration: `${params.service} - ${params.narration}`,
        meta: {
          service: params.service,
          type: 'system_commission',
          isAgentSale: params.isAgentSale,
          agentShare: params.agentShare,
        },
      });

      this.logger.log(`💰 Credited ₦${params.amount} to system admin (${systemAdmin.email})`);

      return systemAdmin;
    } catch (error) {
      this.logger.error(`❌ Failed to credit system admin: ${error.message}`, error.stack);
      return null;
    }
  }

  /* =========================
     UTILITIES
  ========================== */
  private generateReference(service: string): string {
    return `${service}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private encryptPin(pin: string): string {
    const secret = process.env.APP_SECRET_KEY;
    if (!secret) throw new Error('APP_SECRET_KEY missing in environment');

    const key = crypto.createHash('sha256').update(secret).digest();
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    return `${iv.toString('hex')}:${cipher.update(pin, 'utf8', 'hex') + cipher.final('hex')}`;
  }

  decryptPin(encrypted: string): string {
    const secret = process.env.APP_SECRET_KEY;
    if (!secret) throw new Error('APP_SECRET_KEY missing in environment');

    const [ivHex, data] = encrypted.split(':');
    const key = crypto.createHash('sha256').update(secret).digest();
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    return decipher.update(data, 'hex', 'utf8') + decipher.final('utf8');
  }

  /* =========================
     QUERIES
  ========================== */
  async getVendedPins(userId: string) {
    return this.prisma.vendedPin.findMany({
      where: { userId },
      include: {
        ServiceProduct: { select: { code: true, name: true } },
        ServiceVariation: { select: { variationCode: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getVendedPinByReference(reference: string) {
    return this.prisma.vendedPin.findUnique({
      where: { reference },
      include: {
        ServiceProduct: true,
        ServiceVariation: true,
      },
    });
  }

  async getAvailableServices() {
    const products = await this.prisma.serviceProduct.findMany({
      where: { isActive: true },
      include: {
        variations: {
          where: { isActive: true },
          select: {
            id: true,
            variationCode: true,
            name: true,
            sellingPrice: true,
            aggregatorPrice: true,
            fixedPrice: true,
            isActive: true,
          },
        },
      },
    });

    return products.map((product) => ({
      id: product.id,
      code: product.code,
      name: product.name,
      description: product.description,
      isActive: product.isActive,
      aggregator: product.activeAggregator,
      variations: product.variations,
    }));
  }

  async getServiceDetails(service: string, variationCode?: string) {
    const serviceProduct = await this.prisma.serviceProduct.findUnique({
      where: { code: service.toUpperCase() },
      include: {
        variations: {
          where: {
            ...(variationCode ? { variationCode } : { isActive: true }),
          },
        },
      },
    });

    if (!serviceProduct) {
      throw new NotFoundException(`Service ${service} not found`);
    }

    return {
      id: serviceProduct.id,
      code: serviceProduct.code,
      name: serviceProduct.name,
      description: serviceProduct.description,
      isActive: serviceProduct.isActive,
      aggregator: serviceProduct.activeAggregator,
      variations: serviceProduct.variations,
    };
  }

  async getServiceHistory(userId: string, service?: string) {
    const where: any = { userId };
    if (service) {
      where.ServiceProduct = {
        code: service.toUpperCase(),
      };
    }

    return this.prisma.vendedPin.findMany({
      where,
      include: {
        ServiceProduct: { select: { code: true, name: true } },
        ServiceVariation: { select: { variationCode: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private normalizePhoneNumber(phone: string): string | null {
    if (!phone) return null;

    let cleaned = phone.replace(/[\s\-\(\)]/g, '');

    if (cleaned.startsWith('+234')) {
      cleaned = '0' + cleaned.substring(4);
    } else if (cleaned.startsWith('234')) {
      cleaned = '0' + cleaned.substring(3);
    }

    const nigerianPhoneRegex = /^0[7-9][0-1]\d{8}$/;
    return nigerianPhoneRegex.test(cleaned) ? cleaned : null;
  }


  /* =========================
   COMPLETE PURCHASE AFTER CARD PAYMENT
   (Called from webhook)
========================== */
  async completePurchaseAfterPayment(metadata: any, paystackData: any) {
    let {
      userId,
      service,
      variationCode,
      phone,
      email,
      profileId,
      agentId,
    } = metadata

    // Sanitize metadata
    if (userId === 'null' || userId === '' || userId === undefined) {
      userId = null
    }

    if (agentId === 'null' || agentId === '' || agentId === undefined) {
      agentId = null
    }

    if (profileId === 'null' || profileId === '' || profileId === undefined) {
      profileId = null
    }

    this.logger.log(
      `💳 Completing purchase after payment: ${service} - ${variationCode} (userId: ${userId}, agentId: ${agentId}, profileId: ${profileId})`
    )

    /* 1️⃣ Load variation + product */
    const variation = await this.prisma.serviceVariation.findFirst({
      where: {
        variationCode,
        isActive: true,
        ServiceProduct: {
          code: service.toUpperCase(),
          isActive: true,
        },
      },
      include: { ServiceProduct: true },
    })

    if (!variation) {
      throw new BadRequestException('Service variation not available')
    }

    /* 1.5️⃣ Validate JAMB Profile ID */
    if (service.toUpperCase() === 'JAMB' && !profileId) {
      this.logger.error('❌ JAMB Profile ID missing from payment metadata')

      // ✅ Log to failed purchases for manual intervention
      await this.logFailedPurchase({
        reference: paystackData.reference,
        userId: userId || null,
        service,
        variationCode,
        amount: paystackData.amount / 100,
        error: 'JAMB Profile ID missing',
        metadata: { paystackData, metadata },
        canRetry: false, // Cannot retry without profile ID
      })

      throw new BadRequestException({
        statusCode: 400,
        message: 'JAMB Profile ID required',
        details: 'Profile ID was not provided. Please contact support with reference: ' + paystackData.reference,
      })
    }


    /* 2️⃣ Check if already processed (idempotency) */
    const existingPin = await this.prisma.vendedPin.findUnique({
      where: { reference: paystackData.reference },
    })

    if (existingPin) {
      this.logger.warn(`⚠️ Purchase already processed: ${paystackData.reference}`)
      return { skipped: true, reference: paystackData.reference }
    }

    /* 3️⃣ Resolve aggregator provider */
    const provider = this.aggregatorRegistry.getProvider({
      aggregator: variation.ServiceProduct.activeAggregator,
      service: variation.ServiceProduct.code,
    })

    if (!provider) {
      throw new BadRequestException('Service provider not configured')
    }

    /* 4️⃣ Call aggregator with RETRY LOGIC */
    this.logger.log(
      `Calling ${variation.ServiceProduct.activeAggregator} for ${service}${profileId ? ` with Profile ${profileId}` : ''}`
    )

    let result: any
    let lastError: any

    // ✅ RETRY LOGIC: Try up to 3 times with exponential backoff
    const maxRetries = 3
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        result = await provider.purchase({
          userId: userId ?? 'GUEST',
          service: variation.ServiceProduct.code,
          variationCode: variation.variationCode,
          amount: Number(variation.aggregatorPrice),
          phone: phone || '',
          reference: paystackData.reference,
          profileId,
        })

        this.logger.log(`✅ Purchase successful: ${paystackData.reference} (attempt ${attempt}/${maxRetries})`)
        break // Success, exit retry loop

      } catch (error: any) {
        lastError = error

        // Check if error is retryable (network issues)
        const isRetryable = this.isRetryableError(error)

        if (!isRetryable) {
          this.logger.error(
            `❌ Non-retryable error on attempt ${attempt}: ${error.message}`
          )
          throw error // Don't retry for non-network errors
        }

        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000 // 2s, 4s, 8s
          this.logger.warn(
            `⚠️ Attempt ${attempt}/${maxRetries} failed: ${error.message}. Retrying in ${delay}ms...`
          )
          await this.sleep(delay)
        } else {
          this.logger.error(
            `❌ All ${maxRetries} attempts failed: ${error.message}`
          )
          throw error
        }
      }
    }

    if (!result) {
      throw lastError || new Error('Purchase failed after retries')
    }

    /* 5️⃣ Save to database & process commission */
    try {
      const vendedPin = await this.prisma.$transaction(
        async tx => {
          /* Save vended PIN */
          const pin = await tx.vendedPin.create({
            data: {
              reference: paystackData.reference,
              serviceProductId: variation.ServiceProduct.id,
              serviceVariationId: variation.id,
              aggregator: variation.ServiceProduct.activeAggregator,
              aggregatorReference: result.aggregatorReference,
              pin: this.encryptPin(result.pin),
              serialNumber: result.serial,
              profileCode: profileId,
              customerName: customerName || null, // ✅ Add this
              amount: variation.sellingPrice,
              costPrice: variation.aggregatorPrice,
              sellingPrice: variation.sellingPrice,
              userId,
              agentId,
              customerEmail: email,
              customerPhone: phone,
              status: TransactionStatus.VENDED,
            },
          })

          /* Process commission distribution */
          await this.processCommissionTx(tx, {
            userId,
            agentId,
            variation,
            reference: paystackData.reference,
          })

          return pin
        },
        {
          timeout: 15000,
        }
      )

      this.logger.log(`💾 PIN saved and commission processed`)

      // ✅ Send PIN email (async, don't block)
      setImmediate(async () => {
        if (email) {
          try {
            let customerName = 'Valued Customer'
            if (userId) {
              const user = await this.prisma.user.findUnique({
                where: { id: userId },
                select: { firstName: true, lastName: true },
              })
              customerName = user ? `${user.firstName} ${user.lastName || ''}`.trim() : customerName
            }

            await this.mailService.sendPinNotification({
              to: email,
              pin: result.pin,
              serial: result.serial,
              service: variation.ServiceProduct.name,
              variation: variation.name,
              reference: paystackData.reference,
              amount: variation.sellingPrice.toString(),
              profileCode: profileId,
              customerName,
            })

            this.logger.log(`📧 PIN notification sent to CUSTOMER: ${email}`)
          } catch (emailError) {
            this.logger.error(`⚠️ Failed to send PIN email to ${email}:`, emailError.message)
          }
        }
      })

      return {
        success: true,
        reference: paystackData.reference,
        pin: result.pin,
        serial: result.serial,
        vendedPinId: vendedPin.id,
      }

    } catch (error: any) {
      this.logger.error(
        `❌ Database transaction failed after successful VTPASS: ${error.message}`,
        error.stack
      )

      // ✅ Log for manual retry - PIN was generated but not saved!
      await this.logFailedPurchase({
        reference: paystackData.reference,
        userId: userId || null,
        service,
        variationCode,
        amount: paystackData.amount / 100,
        error: `DB Error: ${error.message}`,
        metadata: {
          paystackData,
          metadata,
          vtpassResult: result, // ✅ Save VTPASS result for recovery
        },
        canRetry: true,
      })

      throw error
    }
  }

  /* =========================
     HELPER: Check if Error is Retryable
  ========================== */
  private isRetryableError(error: any): boolean {
    const retryableCodes = [
      'ECONNRESET',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'ENOTFOUND',
      'EAI_AGAIN',
      'ENETUNREACH',
      'EHOSTUNREACH',
    ]

    const retryableMessages = [
      'network',
      'timeout',
      'ESOCKETTIMEDOUT',
      'socket hang up',
    ]

    // Check error code
    if (error.code && retryableCodes.includes(error.code)) {
      return true
    }

    // Check error message
    const errorMessage = error.message?.toLowerCase() || ''
    return retryableMessages.some(msg => errorMessage.includes(msg.toLowerCase()))
  }

  /* =========================
     HELPER: Sleep Function
  ========================== */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /* =========================
   HELPER: Log Failed Purchase
========================== */
  private async logFailedPurchase(params: {
    reference: string
    userId: string | null
    service: string
    variationCode: string
    amount: number
    error: string
    metadata: any
    canRetry: boolean
  }) {
    try {
      // 1️⃣ Save to database
      await this.prisma.failedPurchase.create({
        data: {
          reference: params.reference,
          userId: params.userId,
          service: params.service,
          variationCode: params.variationCode,
          amount: params.amount,
          error: params.error,
          metadata: params.metadata,
          canRetry: params.canRetry,
          retryCount: 0,
        },
      })

      this.logger.log(`📝 Logged failed purchase for manual review: ${params.reference}`)

      // 2️⃣ Send email alert to admin (only if retryable)
      if (params.canRetry) {
        try {
          await this.mailService.sendGenericEmail(
            process.env.ADMIN_ALERT_EMAIL || 'admin@krosscheckapp.com',
            {
              subject: `⚠️ Failed Purchase Requires Retry: ${params.reference}`,
              body: `
              <h2>Failed Purchase Alert</h2>
              <p><strong>Reference:</strong> ${params.reference}</p>
              <p><strong>Service:</strong> ${params.service}</p>
              <p><strong>Amount:</strong> ₦${params.amount}</p>
              <p><strong>Error:</strong> ${params.error}</p>
              <p><strong>Customer Email:</strong> ${params.metadata.metadata?.email || 'N/A'}</p>
              <p><a href="${process.env.ADMIN_URL || process.env.FRONTEND_URL}/admin/failed-purchases">View in Admin Panel</a></p>
            `,
            }
          )

          this.logger.log(`📧 Alert sent to admin for failed purchase: ${params.reference}`)
        } catch (emailError) {
          // Don't throw - email failure shouldn't block the logging
          this.logger.error(`Failed to send admin alert email: ${emailError.message}`)
        }
      }

    } catch (logError) {
      this.logger.error(`Failed to log failed purchase: ${logError.message}`)
    }
  }

  /* =========================
   RETRY FAILED PURCHASE (Admin)
========================== */
  async retryFailedPurchase(reference: string) {
    const failed = await this.prisma.failedPurchase.findUnique({
      where: { reference },
    })

    if (!failed) {
      throw new NotFoundException('Failed purchase not found')
    }

    if (failed.resolved) {
      throw new BadRequestException('Purchase already resolved')
    }

    if (!failed.canRetry) {
      throw new BadRequestException('Purchase cannot be automatically retried. Manual intervention required.')
    }

    // Update retry count
    await this.prisma.failedPurchase.update({
      where: { reference },
      data: {
        retryCount: failed.retryCount + 1,
        lastRetryAt: new Date(),
      },
    })

    try {
      // Extract metadata
      const metadata = failed.metadata as any
      const paystackData = metadata.paystackData || {}

      // Retry the purchase
      const result = await this.completePurchaseAfterPayment(
        metadata.metadata || metadata,
        paystackData
      )

      // Mark as resolved
      await this.prisma.failedPurchase.update({
        where: { reference },
        data: {
          resolved: true,
          resolvedAt: new Date(),
        },
      })

      return {
        success: true,
        message: 'Purchase retried successfully',
        result,
      }
    } catch (error: any) {
      this.logger.error(`Retry failed for ${reference}: ${error.message}`)

      throw new BadRequestException({
        message: 'Retry failed',
        details: error.message,
        canRetryAgain: this.isRetryableError(error),
      })
    }
  }

  /* =========================
     GET FAILED PURCHASES (Admin)
  ========================== */
  async getFailedPurchases(resolved: boolean = false) {
    return this.prisma.failedPurchase.findMany({
      where: { resolved },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
  }


  // src/multiservice/services.service.ts

  /**
   * Verify Profile (JAMB, WAEC, etc.) before purchase
   */
  async verifyProfile(dto: { service: string; profileId: string }) {
    const { service, profileId } = dto;

    // Load service product
    const serviceProduct = await this.prisma.serviceProduct.findUnique({
      where: { code: service.toUpperCase() },
    });

    if (!serviceProduct || !serviceProduct.isActive) {
      throw new BadRequestException('Service not available');
    }

    try {
      // Get the provider using getProvider() method
      const provider = this.aggregatorRegistry.getProvider({
        aggregator: serviceProduct.activeAggregator,
        service: serviceProduct.code,
      });

      if (!provider) {
        throw new BadRequestException('Service provider not configured');
      }

      // Check if provider supports verification (optional method)
      if (!provider.verifyProfile) {
        return {
          valid: false,
          message: 'Profile verification not available for this service',
        };
      }

      // Call verification method
      const result = await provider.verifyProfile({
        billersCode: profileId,
        serviceID: service.toLowerCase(),
      });

      if (!result.valid) {
        return {
          valid: false,
          message: 'Invalid profile code. Please check and try again.',
        };
      }

      return {
        valid: true,
        profileId,
        customerName: result.name,
        phone: result.phone,
        email: result.email,
        message: 'Profile verified successfully',
      };

    } catch (error: any) {
      this.logger.error(`Profile verification failed: ${error.message}`);

      throw new BadRequestException({
        statusCode: 400,
        message: 'Profile verification failed',
        details: 'Unable to verify profile at this time. You can still proceed with purchase.',
      });
    }
  }
}