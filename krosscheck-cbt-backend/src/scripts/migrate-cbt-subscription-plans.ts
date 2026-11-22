import { PrismaClient } from '@prisma/client';


declare const process: { argv: string[]; exitCode?: number };


const prisma = new PrismaClient();

const PRODUCT_KEY = 'CBT_SECTOR_ACCESS';
const LEGACY_CODE = 'PREMIUM_LEGACY'; // old ₦1,000 plan: kept as history, made inactive

const PRO_PRICE = '3500';

function priceIs(actual: { toString(): string }, expected: number) {
    return Number(actual.toString()) === expected;
}

async function main() {
    const apply = process.argv.includes('--apply');

    console.log('\n========== CBT PLAN MIGRATION ==========');
    console.log(`Mode: ${apply ? 'APPLY CHANGES' : 'DRY RUN'}`);

    const [basicPremium, currentPremium, legacyPremium, existingFree] = await Promise.all([
        prisma.plan.findUnique({ where: { code: 'BASIC_PREMIUM' } }),
        prisma.plan.findUnique({ where: { code: 'PREMIUM' } }),
        prisma.plan.findUnique({ where: { code: LEGACY_CODE } }),
        prisma.plan.findUnique({ where: { code: 'FREE' } }),
    ]);

    if (!basicPremium || !currentPremium || !legacyPremium) {
        throw new Error(
            `Required plans not found. Expected BASIC_PREMIUM, PREMIUM and ${LEGACY_CODE}. ` +
            'If this migration already ran, do not run it again.',
        );
    }

    if (!priceIs(basicPremium.price, 2500)) {
        throw new Error(`BASIC_PREMIUM price is unexpected: ${basicPremium.price}`);
    }
    if (!priceIs(currentPremium.price, 3500)) {
        throw new Error(`PREMIUM price is unexpected: ${currentPremium.price}`);
    }
    if (!priceIs(legacyPremium.price, 1000)) {
        throw new Error(`${LEGACY_CODE} price is unexpected: ${legacyPremium.price}`);
    }

    const [legacySubs, legacySectorPlan, legacySectorRequired] = await Promise.all([
        prisma.subscription.count({ where: { planId: legacyPremium.id } }),
        prisma.sector.count({ where: { planId: legacyPremium.id } }),
        prisma.sector.count({ where: { requiredPlanId: legacyPremium.id } }),
    ]);

    console.log('\nCurrent plans:');
    console.table([
        { code: legacyPremium.code, price: legacyPremium.price.toString(), becomes: 'inactive (history only)' },
        { code: basicPremium.code, price: basicPremium.price.toString(), becomes: 'PREMIUM at 2500' },
        { code: currentPremium.code, price: currentPremium.price.toString(), becomes: `PRO at ${PRO_PRICE}` },
        ...(existingFree
            ? [{ code: existingFree.code, price: existingFree.price.toString(), becomes: 'FREE (kept)' }]
            : [{ code: 'FREE', price: '-', becomes: 'FREE (will be created)' }]),
    ]);

    console.log('\nRecords that will be moved onto PREMIUM:');
    console.table([
        { what: 'Subscriptions on the old plan', count: legacySubs },
        { what: 'Sectors with planId on the old plan', count: legacySectorPlan },
        { what: 'Sectors with requiredPlanId on the old plan', count: legacySectorRequired },
    ]);

    if (!apply) {
        console.log('\nDRY RUN COMPLETE. No database records were changed.');
        console.log('Review the output above, then rerun with --apply to execute.');
        return;
    }

    await prisma.$transaction(async (tx) => {
        const product = await tx.subscriptionProduct.upsert({
            where: { key: PRODUCT_KEY },
            update: { name: 'CBT Sector Access', isActive: true },
            create: { key: PRODUCT_KEY, name: 'CBT Sector Access', isActive: true },
        });

        await tx.plan.upsert({
            where: { code: 'FREE' },
            update: {
                name: 'Free',
                price: '0',
                subscriptionProductId: product.id,
                isActive: true,
            },
            create: {
                name: 'Free',
                code: 'FREE',
                description: 'Free access to the CBT platform.',
                price: '0',
                billingCycle: basicPremium.billingCycle,
                features: {},
                isActive: true,
                subscriptionProductId: product.id,
            },
        });

        // Old ₦3,500 PREMIUM -> PRO (must go first so the PREMIUM code is free).
        await tx.plan.update({
            where: { id: currentPremium.id },
            data: {
                code: 'PRO',
                name: 'Pro',
                price: PRO_PRICE,
                subscriptionProductId: product.id,
                isActive: true,
            },
        });

        // Old BASIC_PREMIUM (₦2,500) -> PREMIUM.
        await tx.plan.update({
            where: { id: basicPremium.id },
            data: {
                code: 'PREMIUM',
                name: 'Premium',
                subscriptionProductId: product.id,
                isActive: true,
            },
        });

        // Move everything off the old ₦1,000 plan.
        await tx.subscription.updateMany({
            where: { planId: legacyPremium.id },
            data: { planId: basicPremium.id },
        });
        await tx.sector.updateMany({
            where: { planId: legacyPremium.id },
            data: { planId: basicPremium.id },
        });
        await tx.sector.updateMany({
            where: { requiredPlanId: legacyPremium.id },
            data: { requiredPlanId: basicPremium.id },
        });

        // Keep the old plan for history, but make it inactive. Code is unchanged.
        await tx.plan.update({
            where: { id: legacyPremium.id },
            data: {
                isActive: false,
                subscriptionProductId: product.id,
            },
        });

        console.log('\nMigration changes applied inside transaction.');
    });

    const result = await prisma.plan.findMany({
        where: { code: { in: ['FREE', 'PREMIUM', 'PRO', LEGACY_CODE] } },
        orderBy: { price: 'asc' },
        select: {
            id: true,
            code: true,
            name: true,
            price: true,
            isActive: true,
            subscriptionProduct: { select: { key: true } },
        },
    });

    console.log('\n========== RESULTING PLANS ==========');
    console.table(
        result.map((plan) => ({
            id: plan.id,
            code: plan.code,
            name: plan.name,
            price: plan.price.toString(),
            active: plan.isActive,
            product: plan.subscriptionProduct?.key ?? 'NOT ATTACHED',
        })),
    );

    const [remainingSubs, remainingSectorPlan, remainingSectorRequired] = await Promise.all([
        prisma.subscription.count({ where: { planId: legacyPremium.id } }),
        prisma.sector.count({ where: { planId: legacyPremium.id } }),
        prisma.sector.count({ where: { requiredPlanId: legacyPremium.id } }),
    ]);

    console.log(
        `\nStill pointing to the old plan: subscriptions=${remainingSubs}, ` +
        `sector.planId=${remainingSectorPlan}, sector.requiredPlanId=${remainingSectorRequired}`,
    );

    if (remainingSubs !== 0 || remainingSectorPlan !== 0 || remainingSectorRequired !== 0) {
        throw new Error('Verification failed: some records still reference the old plan.');
    }

    console.log('\nCBT PLAN MIGRATION COMPLETED SUCCESSFULLY.');
}

main()
    .catch((error) => {
        console.error('\nCBT PLAN MIGRATION FAILED:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });