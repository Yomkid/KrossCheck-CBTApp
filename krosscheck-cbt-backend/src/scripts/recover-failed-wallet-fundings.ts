// scripts/recover-failed-wallet-fundings.ts
import { PrismaClient, Prisma, NotificationType } from '@prisma/client';
import { PaystackService } from '../src/wallet/payment-gateways/paystack.service';
import { ConfigService } from '@nestjs/config';
import * as dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const prisma = new PrismaClient();

// Helper class for Paystack without DI
class SimplePaystackService {
  private readonly secretKey: string;
  
  constructor() {
    this.secretKey = process.env.PAYSTACK_SECRET_KEY || '';
    if (!this.secretKey) {
      throw new Error('PAYSTACK_SECRET_KEY is not defined');
    }
  }

  async verifyTransaction(reference: string) {
    try {
      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${this.secretKey}`,
          },
        }
      );
      
      return response.data;
    } catch (error) {
      console.error(`Paystack verification error for ${reference}:`, error.message);
      throw error;
    }
  }
}

// Simple mail service for scripts
class SimpleMailService {
  async sendWalletCreditNotification(params: {
    to: string;
    userName: string;
    amount: string;
    reference: string;
    balanceBefore: string;
    balanceAfter: string;
    narration?: string;
  }) {
    console.log(`📧 [SIMULATED] Email sent to ${params.to}:`);
    console.log(`   Subject: Wallet Credit Notification`);
    console.log(`   Amount: ₦${params.amount}`);
    console.log(`   Reference: ${params.reference}`);
    console.log(`   Balance: ${params.balanceBefore} → ${params.balanceAfter}`);
    
    // In production, implement actual email sending
    // For now, just log it
    return Promise.resolve();
  }
}

interface FailedPayment {
  payment_id: string;
  reference: string;
  amount: number;
  currency: string;
  payment_status: string;
  metadata: any;
  created_at: Date;
  updated_at: Date;
  user_id: string;
  customer_email: string;
  user_email: string | null;
  first_name: string | null;
  last_name: string | null;
  wallet_id: string | null;
  current_wallet_balance: Prisma.Decimal | null;
  wallet_transaction_id: string | null;
  wallet_transaction_amount: Prisma.Decimal | null;
  wallet_transaction_status: string | null;
}

interface RecoveryResult {
  reference: string;
  userId: string;
  amount: number;
  success: boolean;
  skipped?: boolean;
  error?: string;
  transactionId?: string;
  timestamp: string;
}

class RecoveryService {
  private paystackService: SimplePaystackService;
  private mailService: SimpleMailService;

  constructor() {
    this.paystackService = new SimplePaystackService();
    this.mailService = new SimpleMailService();
  }

  async findFailedWalletCredits(startDate: Date, endDate: Date): Promise<FailedPayment[]> {
    console.log('🔍 Searching for failed wallet credits...');
    console.log(`📅 Period: ${startDate.toISOString()} to ${endDate.toISOString()}\n`);
    
    // Find all successful Paystack charges that should have credited wallets
    const payments = await prisma.$queryRaw<FailedPayment[]>`
      SELECT 
        p.id as payment_id,
        p.reference,
        p.amount,
        p.currency,
        p.status as payment_status,
        p.metadata,
        p.created_at,
        p.updated_at,
        p.user_id,
        p.customer_email,
        u.email as user_email,
        u.first_name,
        u.last_name,
        w.id as wallet_id,
        w.balance as current_wallet_balance,
        wt.id as wallet_transaction_id,
        wt.amount as wallet_transaction_amount,
        wt.status as wallet_transaction_status
      FROM 
        payments p
      LEFT JOIN 
        users u ON p.user_id = u.id
      LEFT JOIN 
        wallets w ON p.user_id = w.user_id
      LEFT JOIN 
        wallet_transactions wt ON p.reference = wt.reference
      WHERE 
        p.status = 'COMPLETED'
        AND JSON_EXTRACT(p.metadata, '$.type') = 'wallet_funding'
        AND p.created_at BETWEEN ${startDate} AND ${endDate}
        AND (wt.id IS NULL OR wt.status != 'PAID')
      ORDER BY 
        p.created_at DESC
    `;

    console.log(`📊 Found ${payments.length} potential failed wallet credits\n`);
    return payments;
  }

  async verifyWithPaystack(reference: string) {
    try {
      console.log(`  🔐 Verifying with Paystack: ${reference}`);
      
      const response = await this.paystackService.verifyTransaction(reference);
      
      if (response.status && response.data.status === 'success') {
        console.log(`  ✅ Paystack verification: SUCCESS`);
        console.log(`     Amount: ${response.data.amount / 100} ${response.data.currency}`);
        console.log(`     Paid at: ${response.data.paid_at}`);
        return {
          verified: true,
          data: response.data,
        };
      } else {
        console.log(`  ❌ Paystack verification: ${response.data.status || 'FAILED'}`);
        return {
          verified: false,
          data: response.data,
        };
      }
    } catch (error: any) {
      console.log(`  ⚠️ Paystack verification error: ${error.message}`);
      return {
        verified: false,
        error: error.message,
      };
    }
  }

  async manualCreditWallet(params: {
    userId: string;
    amount: number;
    reference: string;
    paymentId: string;
    metadata: any;
  }) {
    try {
      console.log(`  💰 Processing manual credit for user ${params.userId}...`);
      
      // Check if transaction already exists
      const existingTx = await prisma.walletTransaction.findUnique({
        where: { reference: params.reference },
      });

      if (existingTx) {
        console.log(`  ⚠️ Transaction already exists with status: ${existingTx.status}`);
        
        if (existingTx.status === 'PAID') {
          console.log(`  ✅ Already credited, skipping`);
          return {
            success: true,
            skipped: true,
            transactionId: existingTx.id,
            message: 'Already processed',
          };
        }
        
        // Update existing transaction
        await prisma.walletTransaction.update({
          where: { id: existingTx.id },
          data: {
            status: 'PAID',
            meta: {
              ...(existingTx.meta as any),
              recovered: true,
              recoveryDate: new Date().toISOString(),
              originalPaymentId: params.paymentId,
            },
          },
        });

        console.log(`  ✅ Updated existing transaction: ${existingTx.id}`);
        return {
          success: true,
          updated: true,
          transactionId: existingTx.id,
        };
      }

      // Create new transaction
      const result = await prisma.$transaction(async (tx) => {
        // Get or create wallet
        let wallet = await tx.wallet.findUnique({
          where: { userId: params.userId },
        });

        if (!wallet) {
          wallet = await tx.wallet.create({
            data: {
              userId: params.userId,
              balance: 0,
              currency: 'NGN',
              status: 'ACTIVE',
              maxBalance: 100000000,
              maxTransaction: 50000000,
              dailyLimit: 100000000,
            },
          });
          console.log(`  ✅ Created new wallet for user ${params.userId}`);
        }

        const amountDecimal = new Prisma.Decimal(params.amount);
        const before = wallet.balance;
        const after = before.plus(amountDecimal);

        // Create wallet transaction
        const walletTx = await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'CREDIT',
            category: 'WALLET_FUNDING',
            amount: amountDecimal,
            balanceBefore: before,
            balanceAfter: after,
            reference: params.reference,
            status: 'PAID',
            narration: 'Manual recovery: Wallet funding',
            meta: {
              originalPaymentId: params.paymentId,
              recovered: true,
              recoveryDate: new Date().toISOString(),
              originalMetadata: params.metadata,
            } as any,
          },
        });

        // Update wallet balance
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: after },
        });

        return { walletTx, before, after };
      });

      console.log(`  ✅ Successfully credited ${params.amount} to wallet`);
      console.log(`     Transaction ID: ${result.walletTx.id}`);
      console.log(`     Balance: ${result.before} → ${result.after}`);

      return {
        success: true,
        transactionId: result.walletTx.id,
        balanceBefore: result.before.toString(),
        balanceAfter: result.after.toString(),
      };
    } catch (error: any) {
      console.error(`  ❌ Failed to credit wallet: ${error.message}`);
      
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          console.log(`  ⚠️ Duplicate reference detected, transaction already exists`);
          return {
            success: true,
            skipped: true,
            message: 'Duplicate reference',
          };
        }
      }
      
      throw error;
    }
  }

  async sendRecoveryNotification(user: FailedPayment, transaction: any) {
    try {
      if (!user.user_email) return;
      
      console.log(`  📧 Sending notification to ${user.user_email}`);
      
      // Send email
      await this.mailService.sendWalletCreditNotification({
        to: user.user_email,
        userName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Customer',
        amount: (user.amount / 100).toString(),
        reference: user.reference,
        balanceBefore: (user.current_wallet_balance || 0).toString(),
        balanceAfter: ((user.current_wallet_balance || 0) + (user.amount / 100)).toString(),
        narration: 'Wallet funding recovered',
      });

      // Create in-app notification
      await prisma.notification.create({
        data: {
          userId: user.user_id,
          type: 'WALLET_UPDATE' as NotificationType,
          title: 'Wallet Funding Completed',
          message: `Your wallet has been credited with ₦${user.amount / 100}. We apologize for the delay.`,
          data: {
            transactionId: transaction.id,
            amount: user.amount / 100,
            reference: user.reference,
            recovered: true,
          } as any,
        },
      });

      console.log(`  ✅ Notification sent`);
    } catch (error: any) {
      console.error(`  ⚠️ Failed to send notification: ${error.message}`);
    }
  }

  async generateRecoveryReport(results: RecoveryResult[]) {
    const report = {
      generatedAt: new Date().toISOString(),
      totalProcessed: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      skipped: results.filter(r => r.skipped).length,
      totalAmount: results.reduce((sum, r) => sum + (r.amount || 0), 0),
      details: results.map(r => ({
        reference: r.reference,
        userId: r.userId,
        amount: r.amount,
        success: r.success,
        skipped: r.skipped,
        error: r.error,
        transactionId: r.transactionId,
        timestamp: r.timestamp,
      })),
    };

    // Save to file
    const fs = require('fs');
    const filename = `recovery-report-${new Date().toISOString().split('T')[0]}.json`;
    fs.writeFileSync(filename, JSON.stringify(report, null, 2));
    
    console.log(`\n📄 Recovery report saved to: ${filename}`);
    return report;
  }

  async sendAdminAlert(report: any) {
    try {
      console.log('\n📨 [SIMULATED] Admin alert:');
      console.log(`   Subject: Wallet Recovery Process Completed`);
      console.log(`   Total Processed: ${report.totalProcessed}`);
      console.log(`   Successful: ${report.successful}`);
      console.log(`   Failed: ${report.failed}`);
      console.log(`   Skipped: ${report.skipped}`);
      console.log(`   Total Amount: ₦${report.totalAmount}`);
      
      // In production, implement actual email sending
      return Promise.resolve();
    } catch (error: any) {
      console.error('Failed to send admin alert:', error.message);
    }
  }
}

async function main() {
  console.log('🚀 Starting wallet funding recovery process...\n');
  
  const recoveryService = new RecoveryService();
  
  // Define time range (last 7 days)
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);
  
  // Step 1: Find failed credits
  const failedPayments = await recoveryService.findFailedWalletCredits(startDate, endDate);
  
  if (failedPayments.length === 0) {
    console.log('✅ No failed wallet credits found');
    process.exit(0);
  }
  
  const results: RecoveryResult[] = [];
  
  // Step 2: Process each payment
  for (const payment of failedPayments) {
    console.log(`\n--- Processing Payment ${payment.reference} ---`);
    console.log(`   User: ${payment.first_name} ${payment.last_name}`);
    console.log(`   Email: ${payment.customer_email}`);
    console.log(`   Amount: ${payment.amount / 100} ${payment.currency}`);
    console.log(`   Date: ${payment.created_at}`);
    
    const result: RecoveryResult = {
      reference: payment.reference,
      userId: payment.user_id,
      amount: payment.amount / 100,
      timestamp: new Date().toISOString(),
      success: false,
    };
    
    try {
      // Verify with Paystack
      const verification = await recoveryService.verifyWithPaystack(payment.reference);
      
      if (!verification.verified) {
        result.success = false;
        result.error = 'Paystack verification failed';
        results.push(result);
        console.log(`  ❌ Skipping - verification failed`);
        continue;
      }
      
      // Manual credit
      const creditResult = await recoveryService.manualCreditWallet({
        userId: payment.user_id,
        amount: payment.amount / 100,
        reference: payment.reference,
        paymentId: payment.payment_id,
        metadata: payment.metadata,
      });
      
      if (creditResult.success) {
        result.success = true;
        result.skipped = creditResult.skipped || false;
        result.transactionId = creditResult.transactionId;
        
        // Send notification if not skipped
        if (!creditResult.skipped) {
          await recoveryService.sendRecoveryNotification(payment, {
            ...payment,
            id: creditResult.transactionId,
          });
        }
        
        console.log(`  ✅ Recovery ${creditResult.skipped ? 'skipped' : 'completed'}`);
      } else {
        result.success = false;
        result.error = 'Credit failed';
        console.log(`  ❌ Credit failed`);
      }
    } catch (error: any) {
      result.success = false;
      result.error = error.message;
      console.log(`  ❌ Error: ${error.message}`);
    }
    
    results.push(result);
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  // Step 3: Generate report
  console.log('\n📊 Generating recovery report...');
  const report = await recoveryService.generateRecoveryReport(results);
  
  console.log('\n🎯 Recovery Summary:');
  console.log(`   Total processed: ${report.totalProcessed}`);
  console.log(`   Successful: ${report.successful}`);
  console.log(`   Failed: ${report.failed}`);
  console.log(`   Skipped: ${report.skipped}`);
  console.log(`   Total amount: ₦${report.totalAmount}`);
  
  // Step 4: Send admin alert
  await recoveryService.sendAdminAlert(report);
  
  console.log('\n✅ Recovery process completed');
  process.exit(0);
}

// Run the recovery
main().catch(console.error);