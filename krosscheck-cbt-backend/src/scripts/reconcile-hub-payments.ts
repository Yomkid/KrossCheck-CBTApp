// /src/scripts/reconcile-hub-payments.ts
//
// Run with: npx ts-node -r tsconfig-paths/register src/scripts/reconcile-hub-payments.ts
// Add --apply to actually credit wallets. Without it, this only reports.

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { AdminWalletService } from '../projecthub/admin-wallet/admin-wallet.service';
import { TransactionCategory } from '@prisma/client';

async function main() {
    const apply = process.argv.includes('--apply');
    const app = await NestFactory.createApplicationContext(AppModule);

    const prisma = app.get(PrismaService);
    const walletService = app.get(WalletService);
    const adminWalletService = app.get(AdminWalletService);

    const payments = await prisma.hubPayment.findMany({
        where: { status: { in: ['RELEASED', 'PARTIALLY_RELEASED'] } },
        include: {
            order: { select: { id: true, creatorId: true, buyerId: true, agreedPrice: true } },
        },
    });

    console.log(`Found ${payments.length} released/partially-released payments to check.\n`);

    for (const payment of payments) {
        const order = payment.order;
        if (!order) {
            console.log(`⚠️  Payment ${payment.id} has no linked order — skipping.`);
            continue;
        }

        const platformFeeRef = `PLATFORM_FEE_${order.id}`;
        const creatorEarningRef = `CREATOR_EARNING_${order.id}`;

        const [platformTxn, creatorTxn] = await Promise.all([
            prisma.walletTransaction.findUnique({ where: { reference: platformFeeRef } }),
            prisma.walletTransaction.findUnique({ where: { reference: creatorEarningRef } }),
        ]);

        // For PARTIALLY_RELEASED, the amounts should be based on partialAmount,
        // split proportionally the same way the platform fee percentage was applied.
        const isPartial = payment.status === 'PARTIALLY_RELEASED';
        const settleAmount = isPartial
            ? parseFloat(payment.partialAmount!.toString())
            : parseFloat(payment.amount.toString());
        const totalAmount = parseFloat(payment.amount.toString());
        const feeRatio = parseFloat(payment.platformFee.toString()) / totalAmount;
        const platformFee = isPartial
            ? parseFloat((settleAmount * feeRatio).toFixed(2))
            : parseFloat(payment.platformFee.toString());
        const creatorShare = isPartial
            ? parseFloat((settleAmount - platformFee).toFixed(2))
            : parseFloat(payment.creatorShare.toString());

        const missingPlatform = !platformTxn;
        const missingCreator = !creatorTxn;

        if (!missingPlatform && !missingCreator) {
            console.log(`✅ Order ${order.id} — already fully reconciled, skipping.`);
            continue;
        }

        console.log(`\n🔎 Order ${order.id} (payment ${payment.id}, status ${payment.status})`);
        console.log(`   Platform fee ₦${platformFee} — ${missingPlatform ? 'MISSING' : 'present'}`);
        console.log(`   Creator share ₦${creatorShare} — ${missingCreator ? 'MISSING' : 'present'}`);

        if (!apply) continue;

        if (missingPlatform) {
            try {
                await adminWalletService.creditAdminWallet({
                    amount: platformFee,
                    reference: platformFeeRef,
                    category: 'PLATFORM_FEE',
                    narration: `[Reconciliation] Platform fee for order ${order.id}`,
                    meta: { orderId: order.id, paymentId: payment.id, reconciled: true },
                    sourceUserId: order.buyerId,
                    sourceOrderId: order.id,
                });
                console.log(`   → Credited platform fee.`);
            } catch (e: any) {
                console.error(`   ✗ Failed to credit platform fee: ${e.message}`);
            }
        }

        if (missingCreator) {
            const creatorProfile = await prisma.hubCreatorProfile.findUnique({
                where: { id: order.creatorId },
                select: { userId: true },
            });
            if (creatorProfile) {
                try {
                    await walletService.credit({
                        userId: creatorProfile.userId,
                        amount: creatorShare,
                        reference: creatorEarningRef,
                        category: TransactionCategory.SERVICE_PAYMENT,
                        narration: `[Reconciliation] Payment for order ${order.id}`,
                        meta: { orderId: order.id, paymentId: payment.id, reconciled: true },
                    });
                    console.log(`   → Credited creator share.`);
                } catch (e: any) {
                    console.error(`   ✗ Failed to credit creator share: ${e.message}`);
                }
            } else {
                console.error(`   ✗ Could not find creator profile ${order.creatorId} to credit.`);
            }
        }
    }

    console.log(apply ? '\nDone — wallets credited.' : '\nDry run complete — rerun with --apply to actually credit wallets.');
    await app.close();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});