import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    // 1. Register the CBT product and backfill your EXISTING plans onto it
    const cbtProduct = await prisma.subscriptionProduct.upsert({
        where: { key: 'CBT_SECTOR_ACCESS' },
        update: {},
        create: { key: 'CBT_SECTOR_ACCESS', name: 'CBT Sector Access' },
    })

    // Find your existing FREE/PREMIUM/PRO plans by their known codes
    // and attach them to the product — adjust these codes to match
    // whatever your real existing Plan.code values are.
    await prisma.plan.updateMany({
        where: { code: { in: ['FREE', 'PREMIUM', 'PRO'] } },
        data: { subscriptionProductId: cbtProduct.id },
    })

    console.log('✅ CBT plans backfilled onto CBT_SECTOR_ACCESS product')
}

main().catch(console.error).finally(() => prisma.$disconnect())