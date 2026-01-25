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
import { AgentCommissionService } from 'src/agent/agent-commission.service';

@Injectable()
export class ServicesService {
  private readonly logger = new Logger(ServicesService.name);

  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
    private aggregatorRegistry: AggregatorRegistry,
    private paystackService: PaystackService,
    private mailService: MailService,
    private agentCommissionService: AgentCommissionService,
  ) { }

  /* =========================
    PURCHASE SERVICE (CORE)
 ========================== */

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
    quantity?: number;
    callbackUrl?: string; // 👈 ADD THIS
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
      agentId, // ✅ This comes from params (explicit agent assignment)
      quantity,
      callbackUrl,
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

    /* 5️⃣ Calculate total based on quantity */
    const qty = quantity && quantity > 0 ? quantity : 1;

    // ✅ Validate quantity for specific services
    if (service.toUpperCase() === 'JAMB' && qty > 1) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'JAMB PIN only supports quantity of 1',
        details: 'You can only purchase one JAMB PIN per transaction',
      });
    }

    const unitPrice = Number(variation.sellingPrice);
    const totalPrice = unitPrice * qty;

    this.logger.log(`📦 Purchasing ${qty}x ${service} - Total: ₦${totalPrice}`);

    const reference = this.generateReference(service);

    /* 6️⃣ Validate JAMB Profile ID BEFORE PAYMENT */
    if (service.toUpperCase() === 'JAMB' && !profileId) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'JAMB Profile Profile Code required',
        details: 'Please provide your JAMB Profile Code. You can get this from jamb.gov.ng',
      });
    }

    /* 7️⃣ Determine agentId - either from params OR auto-detect from userId */
    let effectiveAgentId: string | null = agentId || null; // ✅ Use different variable name

    // If agentId not explicitly provided, check if current user is an agent
    if (!effectiveAgentId && userId) {
      const agentProfile = await this.prisma.agentProfile.findUnique({
        where: { userId },
        select: { status: true, userId: true },
      });

      if (agentProfile && agentProfile.status === 'APPROVED') {
        effectiveAgentId = agentProfile.userId;
        this.logger.log(`🎯 Agent sale detected: ${effectiveAgentId}`);
      }
    }

    // Validate agentId if provided
    if (effectiveAgentId) {
      const agent = await this.prisma.agentProfile.findUnique({
        where: { userId: effectiveAgentId },
        select: { status: true },
      });

      if (!agent || agent.status !== 'APPROVED') {
        this.logger.warn(`Invalid or non-approved agent: ${effectiveAgentId}`);
        effectiveAgentId = null; // Clear invalid agent
      }
    }

    /* 8️⃣ Card payment - Initialize Paystack */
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

      // 👇 USE THE PROVIDED CALLBACK URL OR FALLBACK TO DEFAULT
      const finalCallbackUrl = callbackUrl ||
        (userId
          ? `${process.env.FRONTEND_URL}/dashboard/services/payment-callback`
          : `${process.env.FRONTEND_URL}/jamb/payment-callback`
        );

      const metadata: any = {
        type: 'pin_purchase',
        userId: userId || null,
        service: variation.ServiceProduct.code,
        variationCode: variation.variationCode,
        phone,
        email: customerEmail,
        customerName: customerName || null,
        profileId: profileId || null,
        agentId: effectiveAgentId || null, // ✅ Use effectiveAgentId
        quantity: qty,
      };

      this.logger.debug(`Paystack metadata: ${JSON.stringify(metadata)}`);
      this.logger.debug(`Callback URL: ${finalCallbackUrl}`);

      // Initialize Paystack payment with total price
      const paystackPayment = await this.paystackService.initializeTransaction({
        email: customerEmail,
        amount: totalPrice * 100,
        reference,
        callback_url: finalCallbackUrl, // 👈 USE DYNAMIC URL
        // callback_url: `${process.env.FRONTEND_URL}/dashboard/services/payment-callback` || `${process.env.FRONTEND_URL}/jamb/payment-callback`,
        metadata,
      });

      return {
        requiresPayment: true,
        paymentUrl: paystackPayment.data.authorization_url,
        reference: paystackPayment.data.reference,
        accessCode: paystackPayment.data.access_code,
        quantity: qty,
        unitPrice: unitPrice,
        totalPrice: totalPrice,
        message: `Complete payment to receive your ${qty} PIN${qty > 1 ? 's' : ''}`,
      };
    }

    /* 9️⃣ Check if Profile ID was used before (JAMB only, warning) */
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

    /* 🔟 Debit wallet (authenticated users only) */
    if (userId && payWithWallet) {
      this.logger.log(`💳 Processing wallet payment for user ${userId} - ₦${totalPrice}`);

      await this.walletService.debit({
        userId,
        amount: totalPrice,
        reference,
        category: TransactionCategory.PIN_PURCHASE,
        narration: `${service} - ${variation.name}${qty > 1 ? ` (${qty}x)` : ''}${profileId ? ` (Profile: ${profileId})` : ''}`,
        meta: { service, variationCode, profileId, quantity: qty },
      });
    }

    try {
      /* 1️⃣1️⃣ Resolve aggregator provider */
      const provider = this.aggregatorRegistry.getProvider({
        aggregator: variation.ServiceProduct.activeAggregator,
        service: variation.ServiceProduct.code,
      });

      if (!provider) {
        throw new BadRequestException('Service provider not configured');
      }

      /* 1️⃣2️⃣ Call aggregator to purchase PIN(s) */
      this.logger.log(
        `Calling ${variation.ServiceProduct.activeAggregator} for ${qty}x ${service}${profileId ? ` with Profile ${profileId}` : ''}`,
      );

      const result = await provider.purchase({
        userId: userId ?? 'GUEST',
        service: variation.ServiceProduct.code,
        variationCode: variation.variationCode,
        amount: Number(variation.aggregatorPrice),
        phone: normalizedPhone,
        reference,
        profileId,
        quantity: qty,
      });

      this.logger.log(`✅ Purchase successful: ${reference}`);

      /* 1️⃣3️⃣ Save to database & process commission */
      const vendedPins: any[] = await this.prisma.$transaction(
        async (tx) => {
          /* Mark wallet transaction as success */
          if (userId && payWithWallet) {
            await this.walletService.markSuccess(reference);
          }

          /* Determine how many PINs to save */
          const pinsToSave = this.determinePinsToSave(result, qty);
          const savedPins: any[] = [];

          this.logger.log(`💾 Saving ${pinsToSave.length} PIN(s) to database`);

          /* Save each PIN as separate record */
          for (let i = 0; i < pinsToSave.length; i++) {
            const pinData = pinsToSave[i];

            const vendedPin = await tx.vendedPin.create({
              data: {
                reference: pinsToSave.length > 1 ? `${reference}-${i + 1}` : reference,
                batchReference: pinsToSave.length > 1 ? reference : null,
                pinIndex: i,
                serviceProductId: variation.ServiceProduct.id,
                serviceVariationId: variation.id,
                aggregator: variation.ServiceProduct.activeAggregator,
                aggregatorReference: result.aggregatorReference || reference,
                pin: this.encryptPin(pinData.pin),
                serialNumber: pinData.serial || null,
                profileCode: profileId || null,
                customerName: customerName || null,
                amount: variation.sellingPrice,
                costPrice: variation.aggregatorPrice,
                sellingPrice: variation.sellingPrice,
                userId: userId ?? null,
                agentId: effectiveAgentId ?? null, // ✅ Use effectiveAgentId
                customerEmail: email || null,
                customerPhone: normalizedPhone,
                status: TransactionStatus.VENDED,
              },
            });

            savedPins.push(vendedPin);
          }

          /* Process commission */
          if (effectiveAgentId) {
            // ✅ Use effectiveAgentId
            // Agent sale - split commission
            await this.processAgentCommission(tx, {
              agentId: effectiveAgentId,
              serviceProductId: variation.ServiceProduct.id,
              variationId: variation.id,
              quantity: qty,
              sellingPrice: Number(variation.sellingPrice),
              aggregatorPrice: Number(variation.aggregatorPrice),
              reference,
              vendedPinId: savedPins[0]?.id,
            });
          } else {
            // Regular sale - system gets 100%
            await this.processCommissionTx(tx, {
              userId,
              agentId: undefined,
              variation,
              reference,
              quantity: qty,
            });
          }

          return savedPins;
        },
        { timeout: 120000 }
      );

      /* 1️⃣4️⃣ Return success response */
      const pinsData = this.determinePinsToSave(result, qty);

      const response = {
        success: true,
        reference,
        service: variation.ServiceProduct.code,
        serviceName: variation.ServiceProduct.name,
        variation: variation.name,
        quantity: qty,
        unitPrice: unitPrice,
        totalPrice: totalPrice,
        amountPaid: totalPrice,
        pins: pinsData.map((p, i) => ({
          pin: p.pin,
          serial: p.serial,
          index: i + 1,
        })),
        profileCode: profileId,
        customerName: customerName || null,
        aggregatorReference: result.aggregatorReference || reference,
        vendedPinIds: vendedPins.map((p) => p.id),
      };

      /* 1️⃣5️⃣ Send PIN email to CUSTOMER */
      setImmediate(async () => {
        try {
          await this.sendPinEmailToCustomer({
            customerEmail: email,
            userId,
            pins: pinsData,
            variation,
            reference,
            profileId,
            customerName,
            serviceName: variation.ServiceProduct.name,
            amount: totalPrice,
            unitPrice: unitPrice,
            quantity: qty,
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
     DETERMINE PINS TO SAVE
     (Handles different aggregator response formats)
  ========================== */
  private determinePinsToSave(result: any, requestedQty: number): Array<{ pin: string; serial?: string }> {
    const pins: Array<{ pin: string; serial?: string }> = [];

    // ✅ Format 1: result.cards array (WAEC/NECO format)
    if (result.cards && Array.isArray(result.cards) && result.cards.length > 0) {
      for (const card of result.cards) {
        pins.push({
          pin: card.Pin || card.pin || '',
          serial: card.Serial || card.serial || '',
        });
      }
      return pins;
    }

    // ✅ Format 2: Single PIN (JAMB format)
    if (result.pin) {
      pins.push({
        pin: result.pin,
        serial: result.serial || result.serialNumber || '',
      });
      return pins;
    }

    // ✅ Format 3: purchased_code with multiple PINs (fallback parsing)
    if (result.purchased_code && typeof result.purchased_code === 'string') {
      // Parse format: "Serial No:WRN123, pin: 456||Serial No:WRN789, pin: 012"
      const pinParts = result.purchased_code.split('||');

      for (const part of pinParts) {
        const serialMatch = part.match(/Serial No:(\w+)/i);
        const pinMatch = part.match(/pin:\s*(\w+)/i);

        if (pinMatch) {
          pins.push({
            pin: pinMatch[1],
            serial: serialMatch ? serialMatch[1] : undefined,
          });
        }
      }

      if (pins.length > 0) {
        return pins;
      }
    }

    // ✅ Fallback: Return requested quantity of default values
    this.logger.warn(`⚠️ Could not parse PIN data from aggregator response, using defaults`);
    for (let i = 0; i < requestedQty; i++) {
      pins.push({
        pin: 'PIN_PARSE_ERROR',
        serial: undefined,
      });
    }

    return pins;
  }

  /* =========================
     SEND PIN EMAIL TO CUSTOMER
  ========================== */
  private async sendPinEmailToCustomer(params: {
    customerEmail?: string;
    userId?: string;
    pins: Array<{ pin: string; serial?: string }>;
    variation: any;
    reference: string;
    profileId?: string;
    customerName?: string;
    serviceName: string;
    amount: number; // Total amount
    unitPrice?: number; // ✅ Add this
    quantity?: number;
  }) {
    const { customerEmail, userId, pins, variation, reference, profileId, serviceName, amount, unitPrice, quantity } = params;

    const amountString = amount.toString();
    const unitPriceString = unitPrice ? unitPrice.toString() : undefined; // ✅ Add this

    let finalCustomerEmail = customerEmail;
    let finalCustomerName = params.customerName || 'Valued Customer';

    if (!finalCustomerEmail && userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, firstName: true, lastName: true },
      });

      if (user?.email) {
        finalCustomerEmail = user.email;
        finalCustomerName = `${user.firstName} ${user.lastName || ''}`.trim() || 'Valued Customer';
      }
    }

    if (!finalCustomerEmail) {
      this.logger.warn(`⚠️ No customer email available for PIN notification: ${reference}`);
      return;
    }

    try {
      await this.mailService.sendPinNotification({
        to: finalCustomerEmail,
        pins,
        service: serviceName,
        variation: variation.name,
        reference,
        amount: amountString, // Total amount
        unitPrice: unitPriceString, // ✅ Unit price
        profileCode: profileId,
        customerName: finalCustomerName,
        quantity: quantity || 1,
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
      quantity?: number; // ✅ Add this
    },
  ) {
    const { userId, agentId, variation, reference, quantity } = params;

    // ✅ Calculate total profit based on quantity
    const qty = quantity || 1;
    const profitPerUnit = Number(variation.sellingPrice) - Number(variation.aggregatorPrice);
    const totalProfit = profitPerUnit * qty;

    if (totalProfit <= 0) {
      this.logger.debug(`No profit to distribute (profit: ₦${totalProfit})`);
      return;
    }

    this.logger.log(`💰 Processing ₦${totalProfit} profit for ${qty}x ${variation.ServiceProduct.code} (Ref: ${reference})`);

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
  // private async creditSystemAdmin(
  //   tx: any,
  //   params: {
  //     amount: number;
  //     reference: string;
  //     service: string;
  //     narration: string;
  //     isAgentSale?: boolean;
  //     agentShare?: string;
  //     totalProfit?: string;
  //     customerReference?: string;
  //   },
  // ): Promise<any> {
  //   try {
  //     const SYSTEM_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@krosscheckapp.com';

  //     let systemAdmin = await tx.user.findUnique({
  //       where: { email: SYSTEM_ADMIN_EMAIL },
  //     });

  //     if (!systemAdmin) {
  //       this.logger.warn(`⚠️ System admin not found by email (${SYSTEM_ADMIN_EMAIL})`);

  //       const systemOrg = await tx.organization.findFirst({
  //         where: { isSystem: true },
  //       });

  //       if (systemOrg) {
  //         const membership = await tx.membership.findFirst({
  //           where: {
  //             orgId: systemOrg.id,
  //             role: {
  //               name: 'System Administrator',
  //               isSystem: true,
  //             },
  //             status: 'ACTIVE',
  //           },
  //           include: { user: true },
  //         });

  //         systemAdmin = membership?.user;
  //       }
  //     }

  //     if (!systemAdmin) {
  //       this.logger.error('❌ System admin not found');
  //       return null;
  //     }

  //     // Ensure wallet exists
  //     await this.walletService.getWallet(systemAdmin.id);

  //     // Credit system admin wallet
  //     await this.walletService.credit({
  //       userId: systemAdmin.id,
  //       amount: params.amount,
  //       reference: params.reference,
  //       category: TransactionCategory.COMMISSION,
  //       narration: `${params.service} - ${params.narration}`,
  //       meta: {
  //         service: params.service,
  //         type: 'system_commission',
  //         isAgentSale: params.isAgentSale,
  //         agentShare: params.agentShare,
  //       },
  //     });

  //     this.logger.log(`💰 Credited ₦${params.amount} to system admin (${systemAdmin.email})`);

  //     return systemAdmin;
  //   } catch (error) {
  //     this.logger.error(`❌ Failed to credit system admin: ${error.message}`, error.stack);
  //     return null;
  //   }
  // }

  // src/multiservice/services.service.ts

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
        this.logger.error('❌ System admin not found');

        // ✅ Log to pending commissions
        await this.logPendingCommission(tx, {
          userId: null,
          amount: params.amount,
          reference: params.reference,
          originalTxRef: params.customerReference || params.reference,
          service: params.service,
          reason: 'SYSTEM_ADMIN_NOT_FOUND',
          metadata: params,
        });

        return null;
      }

      // ✅ Check if wallet exists and is active
      const wallet = await tx.wallet.findUnique({
        where: { userId: systemAdmin.id },
      });

      if (!wallet) {
        this.logger.warn(`⚠️ System admin wallet not found, creating...`);

        try {
          await this.walletService.getWallet(systemAdmin.id);
        } catch (error) {
          this.logger.error(`Failed to create wallet: ${error.message}`);

          // ✅ Log to pending commissions
          await this.logPendingCommission(tx, {
            userId: systemAdmin.id,
            amount: params.amount,
            reference: params.reference,
            originalTxRef: params.customerReference || params.reference,
            service: params.service,
            reason: 'WALLET_CREATION_FAILED',
            metadata: params,
          });

          return systemAdmin;
        }
      }

      if (wallet && wallet.status === 'SUSPENDED') {
        this.logger.warn(`⚠️ System admin wallet is SUSPENDED - Commission pending`);

        // ✅ Log to pending commissions (to be processed when wallet is unsuspended)
        await this.logPendingCommission(tx, {
          userId: systemAdmin.id,
          amount: params.amount,
          reference: params.reference,
          originalTxRef: params.customerReference || params.reference,
          service: params.service,
          reason: 'WALLET_SUSPENDED',
          metadata: params,
        });

        return systemAdmin;
      }

      // ✅ Wallet is active - credit normally
      try {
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

      } catch (creditError) {
        this.logger.error(`❌ Failed to credit wallet: ${creditError.message}`);

        // ✅ Log to pending commissions
        await this.logPendingCommission(tx, {
          userId: systemAdmin.id,
          amount: params.amount,
          reference: params.reference,
          originalTxRef: params.customerReference || params.reference,
          service: params.service,
          reason: `CREDIT_FAILED: ${creditError.message}`,
          metadata: params,
        });

        return systemAdmin;
      }

    } catch (error) {
      this.logger.error(`❌ System admin credit failed: ${error.message}`, error.stack);
      return null;
    }
  }



  /**
   * Process commission for agent sales
   */

  /**
   * Process agent commission
   */
  private async processAgentCommission(
    tx: any,
    params: {
      agentId: string;
      serviceProductId: string;
      variationId: string;
      quantity: number;
      sellingPrice: number;
      aggregatorPrice: number;
      reference: string;
      vendedPinId?: string;
    }
  ) {
    const {
      agentId,
      serviceProductId,
      variationId,
      quantity,
      sellingPrice,
      aggregatorPrice,
      reference,
      vendedPinId,
    } = params;

    // Calculate commission breakdown
    const breakdown = await this.agentCommissionService.calculateCommission({
      agentId,
      serviceProductId,
      variationId,
      quantity,
      sellingPrice,
      aggregatorPrice,
    });

    if (breakdown.agentShare <= 0) {
      this.logger.warn(`No agent commission for ${reference}`);
      return;
    }

    this.logger.log(
      `💰 Agent commission: ₦${breakdown.agentShare} (${breakdown.commissionRate}%) for ${reference}`
    );

    // Get agent's wallet
    const agentWallet = await tx.wallet.findFirst({
      where: {
        userId: agentId,
        status: 'ACTIVE',
      },
    });

    if (!agentWallet) {
      this.logger.error(`Agent wallet not found for ${agentId}`);
      throw new Error('Agent wallet not found');
    }

    // Credit agent wallet
    const agentCommissionRef = `AGENT-COMM-${reference}`;

    await tx.walletTransaction.create({
      data: {
        walletId: agentWallet.id,
        reference: agentCommissionRef,
        type: 'CREDIT',
        amount: breakdown.agentShare,
        balanceBefore: agentWallet.balance,
        balanceAfter: Number(agentWallet.balance) + breakdown.agentShare,
        category: 'COMMISSION',
        status: TransactionStatus.PAID, // ✅ Use enum instead of string
        narration: `Commission from ${reference}`,
      },
    });

    await tx.wallet.update({
      where: { id: agentWallet.id },
      data: {
        balance: {
          increment: breakdown.agentShare,
        },
      },
    });

    // Record agent commission
    await this.agentCommissionService.recordCommission({
      agentId,
      amount: breakdown.agentShare,
      reference: agentCommissionRef,
      service: serviceProductId,
      serviceProductId,
      vendedPinId,
      customerReference: reference,
      metadata: {
        totalProfit: breakdown.totalProfit,
        commissionRate: breakdown.commissionRate,
        systemShare: breakdown.systemShare,
        quantity,
      },
    });

    this.logger.log(`✅ Agent commission credited: ${agentCommissionRef}`);

    // ✅ FETCH AGENT DATA INSIDE TRANSACTION (before setImmediate)
    const agentWithUser = await tx.agentProfile.findUnique({
      where: { userId: agentId },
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

    this.logger.log(`🔍 Agent data fetched: ${agentWithUser?.user?.email || 'NO EMAIL'}`);

    // Credit system wallet with remaining commission
    if (breakdown.systemShare > 0) {
      this.logger.log(`💰 Processing system commission: ₦${breakdown.systemShare}`);

      // Get system admin wallet
      const systemAdminEmail = process.env.SYSTEM_ADMIN_EMAIL || 'admin@krosscheckapp.com';
      const systemAdmin = await tx.user.findUnique({
        where: { email: systemAdminEmail },
        select: { id: true },
      });

      if (!systemAdmin) {
        this.logger.warn('⚠️ System admin not found - logging pending commission');

        await this.logPendingCommission(tx, {
          userId: null,
          amount: breakdown.systemShare,
          reference: `SYSTEM-COMM-${reference}`,
          originalTxRef: reference,
          service: serviceProductId,
          reason: 'SYSTEM_ADMIN_NOT_FOUND',
          metadata: {
            agentId,
            agentShare: breakdown.agentShare,
            totalProfit: breakdown.totalProfit,
          },
        });
        // return;
      }

      const systemWallet = await tx.wallet.findFirst({
        where: {
          userId: systemAdmin.id,
        },
      });

      if (!systemWallet) {
        this.logger.warn('⚠️ System wallet not found - logging pending commission');

        await this.logPendingCommission(tx, {
          userId: systemAdmin.id,
          amount: breakdown.systemShare,
          reference: `SYSTEM-COMM-${reference}`,
          originalTxRef: reference,
          service: serviceProductId,
          reason: 'WALLET_NOT_FOUND',
          metadata: {
            agentId,
            agentShare: breakdown.agentShare,
            totalProfit: breakdown.totalProfit,
          },
        });
        // return;
      }

      if (systemWallet.status === 'SUSPENDED') {
        this.logger.warn('⚠️ System wallet is SUSPENDED - logging pending commission');

        await this.logPendingCommission(tx, {
          userId: systemAdmin.id,
          amount: breakdown.systemShare,
          reference: `SYSTEM-COMM-${reference}`,
          originalTxRef: reference,
          service: serviceProductId,
          reason: 'WALLET_SUSPENDED',
          metadata: {
            agentId,
            agentShare: breakdown.agentShare,
            totalProfit: breakdown.totalProfit,
          },
        });
        // return;
      }

      // Credit system wallet
      const systemCommissionRef = `SYSTEM-COMM-${reference}`;

      await tx.walletTransaction.create({
        data: {
          walletId: systemWallet.id,
          reference: systemCommissionRef,
          type: 'CREDIT',
          amount: breakdown.systemShare,
          balanceBefore: systemWallet.balance,
          balanceAfter: Number(systemWallet.balance) + breakdown.systemShare,
          category: 'COMMISSION',
          status: TransactionStatus.PAID, // ✅ Use enum instead of string
          narration: `System commission from ${reference}`,
        },
      });

      await tx.wallet.update({
        where: { id: systemWallet.id },
        data: {
          balance: {
            increment: breakdown.systemShare,
          },
        },
      });

      this.logger.log(`✅ System commission credited: ₦${breakdown.systemShare}`);

      // Send notification to admin (async, don't block transaction)
      setImmediate(async () => {
        try {
          await this.mailService.sendSystemCommissionNotification({
            to: systemAdminEmail,
            adminName: 'System Administrator',
            amount: breakdown.systemShare.toString(),
            service: serviceProductId,
            reference: systemCommissionRef,
            totalProfit: breakdown.totalProfit.toString(),
            customerReference: reference,
            isAgentSale: true,
            agentShare: breakdown.agentShare.toString(),
          });
        } catch (emailError) {
          this.logger.error('Failed to send system commission email:', emailError.message);
        }
      });

    }


    // Send notification to agent (async, don't block transaction)
    // ✅ Send notification to agent (use already-fetched data)
    if (agentWithUser?.user?.email) {
      this.logger.log(`🎯 Setting up agent email for: ${agentWithUser.user.email}`); // ✅ Add this BEFORE setImmediate

      setImmediate(async () => {
        this.logger.log(`🚀 Inside setImmediate - about to send email`); // ✅ Add this FIRST thing inside

        try {
          this.logger.log(`📧 Sending commission email to: ${agentWithUser.user.email}`);

          await this.mailService.sendAgentCommissionNotification({
            to: agentWithUser.user.email,
            agentName: `${agentWithUser.user.firstName} ${agentWithUser.user.lastName}`,
            amount: breakdown.agentShare.toString(),
            service: serviceProductId,
            reference: agentCommissionRef,
            commissionRate: breakdown.commissionRate,
            totalProfit: breakdown.totalProfit.toString(),
            customerReference: reference,
          });

          this.logger.log(`✅ Commission email sent successfully to ${agentWithUser.user.email}`);
        } catch (emailError) {
          this.logger.error('Failed to send agent commission email:', emailError.message);
          this.logger.error('Email error stack:', emailError.stack);
        }
      });
    } else {
      this.logger.warn(`⚠️ No email found for agent ${agentId}`);
    }
  }



  /* =========================
     LOG PENDING COMMISSION
  ========================== */
  private async logPendingCommission(tx: any, params: {
    userId: string | null;
    amount: number;
    reference: string;
    originalTxRef: string;
    service: string;
    reason: string;
    metadata: any;
  }) {
    try {
      await tx.pendingCommission.create({
        data: {
          userId: params.userId,
          amount: params.amount,
          reference: params.reference,
          originalTxRef: params.originalTxRef,
          service: params.service,
          reason: params.reason,
          metadata: params.metadata,
          status: 'PENDING',
        },
      });

      this.logger.warn(`📝 Commission pending: ₦${params.amount} (${params.reason})`);

      // ✅ Move email outside transaction (use setImmediate)
      setImmediate(async () => {
        try {
          await this.mailService.sendGenericEmail(
            process.env.ADMIN_ALERT_EMAIL || 'admin@krosscheckapp.com',
            {
              subject: `⚠️ Pending Commission: ${params.reference}`,
              body: `
              <h2>Commission Could Not Be Credited</h2>
              <p><strong>Amount:</strong> ₦${params.amount}</p>
              <p><strong>Service:</strong> ${params.service}</p>
              <p><strong>Reference:</strong> ${params.reference}</p>
              <p><strong>Reason:</strong> ${params.reason}</p>
              <p><strong>Original Transaction:</strong> ${params.originalTxRef}</p>
              <p>This commission will be automatically retried when the wallet issue is resolved.</p>
            `,
            }
          );
        } catch (emailError) {
          this.logger.error(`Failed to send pending commission email: ${emailError.message}`);
        }
      });

    } catch (logError) {
      this.logger.error(`Failed to log pending commission: ${logError.message}`);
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

  // In your services.service.ts (backend)
  async getAvailableServicesForUsers() {
    const products = await this.prisma.serviceProduct.findMany({
      where: { isActive: true },
      include: {
        variations: {
          where: { isActive: true },
          select: {
            id: true,
            variationCode: true,
            name: true,
            sellingPrice: true, // Only show selling price
            // DO NOT include: aggregatorPrice, commission info, etc.
            isActive: true,
            fixedPrice: true,
          },
        },
      },
      // DO NOT include aggregator info in response
    });

    return products.map(product => ({
      id: product.id,
      code: product.code,
      name: product.name,
      description: product.description,
      isActive: product.isActive,
      variations: product.variations,
      // DO NOT include: activeAggregator, commission fields, etc.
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
      customerName,
      quantity, // ✅ Add this
    } = metadata

    // Sanitize metadata
    if (userId === 'null' || userId === '' || userId === undefined) {
      userId = null
    }

    // if (agentId === 'null' || agentId === '' || agentId === undefined) {
    //   agentId = null
    // }

    // ✅ Validate agent if provided
    if (agentId) {
      const agent = await this.prisma.agentProfile.findUnique({
        where: { userId: agentId },
      });

      if (!agent) {
        this.logger.warn(`Agent not found: ${agentId}`);
        agentId = null; // Clear invalid agentId
      } else if (agent.status !== 'APPROVED') {
        this.logger.warn(`Agent not approved: ${agentId} (${agent.status})`);
        agentId = null; // Clear non-approved agent
      }
    }

    if (profileId === 'null' || profileId === '' || profileId === undefined) {
      profileId = null
    }

    if (customerName === 'null' || customerName === '' || customerName === undefined) {
      customerName = null
    }

    // ✅ Add quantity sanitization
    const qty = quantity && quantity > 0 ? quantity : 1;

    this.logger.log(
      `💳 Completing purchase after payment: ${service} - ${variationCode} (userId: ${userId}, agentId: ${agentId}, profileId: ${profileId}, quantity: ${qty})`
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


    /* 2️⃣ Check if already processed (idempotency) - CHECK BATCH TOO */
    const existingPin = await this.prisma.vendedPin.findFirst({
      where: {
        OR: [
          { reference: paystackData.reference },
          { batchReference: paystackData.reference }
        ]
      },
    })

    if (existingPin) {
      this.logger.warn(`⚠️ Purchase already processed: ${paystackData.reference}`)

      // ✅ Return existing data instead of throwing error
      const allPins = await this.prisma.vendedPin.findMany({
        where: {
          OR: [
            { reference: paystackData.reference },
            { batchReference: paystackData.reference }
          ]
        },
        orderBy: { pinIndex: 'asc' }
      });

      return {
        skipped: true,
        reference: paystackData.reference,
        alreadyProcessed: true,
        pinsCount: allPins.length,
      }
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
      `Calling ${variation.ServiceProduct.activeAggregator} for ${qty}x ${service}${profileId ? ` with Profile ${profileId}` : ''}`
    )

    /* 4️⃣ Call aggregator with RETRY LOGIC */
    let result: any
    let lastError: any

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
          quantity: qty,
        })

        this.logger.log(`✅ Purchase successful: ${paystackData.reference} (attempt ${attempt}/${maxRetries})`)
        break

      } catch (error: any) {
        lastError = error

        // ✅ Check for duplicate request ID
        if (error.message === 'DUPLICATE_REQUEST_ID') {
          this.logger.warn(`⚠️ VTPASS duplicate request detected. Checking database...`)

          // Check if we saved it in a previous attempt
          const existing = await this.prisma.vendedPin.findFirst({
            where: {
              OR: [
                { reference: paystackData.reference },
                { batchReference: paystackData.reference }
              ]
            }
          });

          if (existing) {
            this.logger.log(`✅ Found existing PINs in database from previous attempt`)
            return {
              skipped: true,
              reference: paystackData.reference,
              alreadyProcessed: true,
            }
          } else {
            // PINs exist in VTPASS but not in our DB (transaction timeout)
            // Need to query VTPASS for the PINs
            this.logger.error(`❌ PINs exist in VTPASS but not in database. Manual intervention required.`)

            await this.logFailedPurchase({
              reference: paystackData.reference,
              userId: userId || null,
              service,
              variationCode,
              amount: paystackData.amount / 100,
              error: 'DUPLICATE_REQUEST_ID - PINs purchased but not saved to DB',
              metadata: { paystackData, metadata },
              canRetry: false, // Cannot auto-retry, need manual recovery
            })

            throw new BadRequestException('Transaction in inconsistent state. Support has been notified.')
          }
        }

        const isRetryable = this.isRetryableError(error)

        if (!isRetryable) {
          this.logger.error(
            `❌ Non-retryable error on attempt ${attempt}: ${error.message}`
          )
          throw error
        }

        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000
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
      const vendedPins = await this.prisma.$transaction(
        async tx => {
          /* ✅ Determine how many PINs to save */
          const pinsToSave = this.determinePinsToSave(result, qty);
          const savedPins: any[] = [];

          this.logger.log(`💾 Saving ${pinsToSave.length} PIN(s) to database`);

          /* Save each PIN as separate record */
          for (let i = 0; i < pinsToSave.length; i++) {
            const pinData = pinsToSave[i];

            const pin = await tx.vendedPin.create({
              data: {
                reference: pinsToSave.length > 1 ? `${paystackData.reference}-${i + 1}` : paystackData.reference,
                batchReference: pinsToSave.length > 1 ? paystackData.reference : null,
                pinIndex: i,
                serviceProductId: variation.ServiceProduct.id,
                serviceVariationId: variation.id,
                aggregator: variation.ServiceProduct.activeAggregator,
                aggregatorReference: result.aggregatorReference,
                pin: this.encryptPin(pinData.pin),
                serialNumber: pinData.serial,
                profileCode: profileId,
                customerName: customerName || null,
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

            savedPins.push(pin);
          }

          // ✅ Process commission
          if (agentId) {
            // Agent sale - split commission
            await this.processAgentCommission(tx, {
              agentId,
              serviceProductId: variation.ServiceProduct.id,
              variationId: variation.id,
              quantity: qty,
              sellingPrice: Number(variation.sellingPrice),
              aggregatorPrice: Number(variation.aggregatorPrice),
              reference: paystackData.reference,
              vendedPinId: savedPins[0]?.id,
            });
          } else {
            // Regular sale - system gets 100%
            await this.processCommissionTx(tx, {
              userId,
              agentId,
              variation,
              reference: paystackData.reference,
              quantity: qty,
            });
          }

          return savedPins;
        },
        { timeout: 120000 }

      )

      this.logger.log(`💾 PIN saved and commission processed`)

      // ✅ Send PIN email with all PINs
      const pinsData = this.determinePinsToSave(result, qty);

      setImmediate(async () => {
        if (email) {
          try {
            let emailCustomerName = customerName || 'Valued Customer'

            if (userId && !customerName) {
              const user = await this.prisma.user.findUnique({
                where: { id: userId },
                select: { firstName: true, lastName: true },
              })
              emailCustomerName = user ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Valued Customer'
            }

            // ✅ FIX: Calculate total amount

            const unitPrice = Number(variation.sellingPrice);
            const totalAmount = unitPrice * qty;

            await this.mailService.sendPinNotification({
              to: email,
              pins: pinsData,
              service: variation.ServiceProduct.name,
              variation: variation.name,
              reference: paystackData.reference,
              amount: totalAmount.toString(), // ✅ Total amount
              unitPrice: unitPrice.toString(), // ✅ Add unit price
              profileCode: profileId,
              customerName: emailCustomerName,
              quantity: pinsData.length,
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
        pins: pinsData,
        vendedPinIds: vendedPins.map(p => p.id),
      }

    } catch (error: any) {
      this.logger.error(
        `❌ Database transaction failed after successful VTPASS: ${error.message}`,
        error.stack
      )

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
          vtpassResult: result,
        },
        canRetry: true,
      })

      throw error
    }
  }
  // async completePurchaseAfterPayment(metadata: any, paystackData: any) {
  //   let {
  //     userId,
  //     service,
  //     variationCode,
  //     phone,
  //     email,
  //     profileId,
  //     agentId,
  //     customerName, // ✅ Add this
  //   } = metadata

  //   // Sanitize metadata
  //   if (userId === 'null' || userId === '' || userId === undefined) {
  //     userId = null
  //   }

  //   if (agentId === 'null' || agentId === '' || agentId === undefined) {
  //     agentId = null
  //   }

  //   if (profileId === 'null' || profileId === '' || profileId === undefined) {
  //     profileId = null
  //   }

  //   // ✅ Add customerName sanitization
  //   if (customerName === 'null' || customerName === '' || customerName === undefined) {
  //     customerName = null
  //   }

  //   this.logger.log(
  //     `💳 Completing purchase after payment: ${service} - ${variationCode} (userId: ${userId}, agentId: ${agentId}, profileId: ${profileId})`
  //   )

  //   /* 1️⃣ Load variation + product */
  //   const variation = await this.prisma.serviceVariation.findFirst({
  //     where: {
  //       variationCode,
  //       isActive: true,
  //       ServiceProduct: {
  //         code: service.toUpperCase(),
  //         isActive: true,
  //       },
  //     },
  //     include: { ServiceProduct: true },
  //   })

  //   if (!variation) {
  //     throw new BadRequestException('Service variation not available')
  //   }

  //   /* 1.5️⃣ Validate JAMB Profile ID */
  //   if (service.toUpperCase() === 'JAMB' && !profileId) {
  //     this.logger.error('❌ JAMB Profile ID missing from payment metadata')

  //     // ✅ Log to failed purchases for manual intervention
  //     await this.logFailedPurchase({
  //       reference: paystackData.reference,
  //       userId: userId || null,
  //       service,
  //       variationCode,
  //       amount: paystackData.amount / 100,
  //       error: 'JAMB Profile ID missing',
  //       metadata: { paystackData, metadata },
  //       canRetry: false, // Cannot retry without profile ID
  //     })

  //     throw new BadRequestException({
  //       statusCode: 400,
  //       message: 'JAMB Profile ID required',
  //       details: 'Profile ID was not provided. Please contact support with reference: ' + paystackData.reference,
  //     })
  //   }


  //   /* 2️⃣ Check if already processed (idempotency) */
  //   const existingPin = await this.prisma.vendedPin.findUnique({
  //     where: { reference: paystackData.reference },
  //   })

  //   if (existingPin) {
  //     this.logger.warn(`⚠️ Purchase already processed: ${paystackData.reference}`)
  //     return { skipped: true, reference: paystackData.reference }
  //   }

  //   /* 3️⃣ Resolve aggregator provider */
  //   const provider = this.aggregatorRegistry.getProvider({
  //     aggregator: variation.ServiceProduct.activeAggregator,
  //     service: variation.ServiceProduct.code,
  //   })

  //   if (!provider) {
  //     throw new BadRequestException('Service provider not configured')
  //   }

  //   /* 4️⃣ Call aggregator with RETRY LOGIC */
  //   this.logger.log(
  //     `Calling ${variation.ServiceProduct.activeAggregator} for ${service}${profileId ? ` with Profile ${profileId}` : ''}`
  //   )

  //   let result: any
  //   let lastError: any

  //   // ✅ RETRY LOGIC: Try up to 3 times with exponential backoff
  //   const maxRetries = 3
  //   for (let attempt = 1; attempt <= maxRetries; attempt++) {
  //     try {
  //       result = await provider.purchase({
  //         userId: userId ?? 'GUEST',
  //         service: variation.ServiceProduct.code,
  //         variationCode: variation.variationCode,
  //         amount: Number(variation.aggregatorPrice),
  //         phone: phone || '',
  //         reference: paystackData.reference,
  //         profileId,
  //       })

  //       this.logger.log(`✅ Purchase successful: ${paystackData.reference} (attempt ${attempt}/${maxRetries})`)
  //       break // Success, exit retry loop

  //     } catch (error: any) {
  //       lastError = error

  //       // Check if error is retryable (network issues)
  //       const isRetryable = this.isRetryableError(error)

  //       if (!isRetryable) {
  //         this.logger.error(
  //           `❌ Non-retryable error on attempt ${attempt}: ${error.message}`
  //         )
  //         throw error // Don't retry for non-network errors
  //       }

  //       if (attempt < maxRetries) {
  //         const delay = Math.pow(2, attempt) * 1000 // 2s, 4s, 8s
  //         this.logger.warn(
  //           `⚠️ Attempt ${attempt}/${maxRetries} failed: ${error.message}. Retrying in ${delay}ms...`
  //         )
  //         await this.sleep(delay)
  //       } else {
  //         this.logger.error(
  //           `❌ All ${maxRetries} attempts failed: ${error.message}`
  //         )
  //         throw error
  //       }
  //     }
  //   }

  //   if (!result) {
  //     throw lastError || new Error('Purchase failed after retries')
  //   }

  //   /* 5️⃣ Save to database & process commission */
  //   try {
  //     const vendedPin = await this.prisma.$transaction(
  //       async tx => {
  //         /* Save vended PIN */
  //         const pin = await tx.vendedPin.create({
  //           data: {
  //             reference: paystackData.reference,
  //             serviceProductId: variation.ServiceProduct.id,
  //             serviceVariationId: variation.id,
  //             aggregator: variation.ServiceProduct.activeAggregator,
  //             aggregatorReference: result.aggregatorReference,
  //             pin: this.encryptPin(result.pin),
  //             serialNumber: result.serial,
  //             profileCode: profileId,
  //             customerName: customerName || null,
  //             amount: variation.sellingPrice,
  //             costPrice: variation.aggregatorPrice,
  //             sellingPrice: variation.sellingPrice,
  //             userId,
  //             agentId,
  //             customerEmail: email,
  //             customerPhone: phone,
  //             status: TransactionStatus.VENDED,
  //           },
  //         })

  //         /* Process commission distribution */
  //         await this.processCommissionTx(tx, {
  //           userId,
  //           agentId,
  //           variation,
  //           reference: paystackData.reference,
  //         })

  //         return pin
  //       },
  //       {
  //         timeout: 15000,
  //       }
  //     )

  //     this.logger.log(`💾 PIN saved and commission processed`)

  //     // ✅ Send PIN email (async, don't block)
  //     // When sending email:
  //     // src/multiservice/services.service.ts - Line 1362

  //     setImmediate(async () => {
  //       if (email) {
  //         try {
  //           let emailCustomerName = customerName || 'Valued Customer'

  //           if (userId && !customerName) {
  //             const user = await this.prisma.user.findUnique({
  //               where: { id: userId },
  //               select: { firstName: true, lastName: true },
  //             })
  //             emailCustomerName = user ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Valued Customer'
  //           }

  //           // ✅ Fix: Use pins array instead of pin
  //           await this.mailService.sendPinNotification({
  //             to: email,
  //             pins: [{ pin: result.pin, serial: result.serial }], // ✅ Wrap in array
  //             service: variation.ServiceProduct.name,
  //             variation: variation.name,
  //             reference: paystackData.reference,
  //             amount: variation.sellingPrice.toString(),
  //             profileCode: profileId,
  //             customerName: emailCustomerName,
  //             quantity: 1, // ✅ Add quantity
  //           })

  //           this.logger.log(`📧 PIN notification sent to CUSTOMER: ${email}`)
  //         } catch (emailError) {
  //           this.logger.error(`⚠️ Failed to send PIN email to ${email}:`, emailError.message)
  //         }
  //       }
  //     })

  //     return {
  //       success: true,
  //       reference: paystackData.reference,
  //       pin: result.pin,
  //       serial: result.serial,
  //       vendedPinId: vendedPin.id,
  //     }

  //   } catch (error: any) {
  //     this.logger.error(
  //       `❌ Database transaction failed after successful VTPASS: ${error.message}`,
  //       error.stack
  //     )

  //     // ✅ Log for manual retry - PIN was generated but not saved!
  //     await this.logFailedPurchase({
  //       reference: paystackData.reference,
  //       userId: userId || null,
  //       service,
  //       variationCode,
  //       amount: paystackData.amount / 100,
  //       error: `DB Error: ${error.message}`,
  //       metadata: {
  //         paystackData,
  //         metadata,
  //         vtpassResult: result, // ✅ Save VTPASS result for recovery
  //       },
  //       canRetry: true,
  //     })

  //     throw error
  //   }
  // }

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
  async verifyProfile(dto: {
    service: string;
    profileId: string;
    variationCode?: string; // ✅ Add optional variation
  }) {
    const { service, profileId, variationCode } = dto;

    // Load service product
    const serviceProduct = await this.prisma.serviceProduct.findUnique({
      where: { code: service.toUpperCase() },
    });

    if (!serviceProduct || !serviceProduct.isActive) {
      throw new BadRequestException('Service not available');
    }

    try {
      // Get the provider
      const provider = this.aggregatorRegistry.getProvider({
        aggregator: serviceProduct.activeAggregator,
        service: serviceProduct.code,
      });

      if (!provider) {
        throw new BadRequestException('Service provider not configured');
      }

      // Check if provider supports verification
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
        variationType: variationCode || 'utme', // ✅ Pass variation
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




  //   // If VTPASS doesn't honor quantity, make multiple requests
  // if (qty > 1 && service === 'WAEC') {
  //   const allPins = [];
  //   for (let i = 0; i < qty; i++) {
  //     const result = await provider.purchase({...});
  //     allPins.push(...result.cards);
  //   }
  //   return { cards: allPins };
  // }
  // ```

  // **Option B: Trust VTPASS Quantity (Simpler)**
  // Just use whatever PINs VTPASS returns and inform user.

  // ---

  // ## 🧪 **Expected Logs After Fix**
  // ```
  // 📦 Purchasing 4x WAEC - Total: ₦4800
  // 💳 Completing purchase after payment: WAEC - waecdirect (quantity: 4)
  // Calling VTPASS for 4x WAEC
  // VTPASS WAEC Request: { "quantity": 4 }  ✅
  // 💾 Saving 3 PIN(s) to database  ⚠️ (VTPASS only gave 3)
  // 💰 Processing ₦1200 profit for 4x WAEC  ✅ (correct profit)
  // 📧 PIN notification sent (3 PINs)
}