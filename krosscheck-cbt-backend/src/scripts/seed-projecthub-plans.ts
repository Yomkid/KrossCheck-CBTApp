import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const product = await prisma.subscriptionProduct.upsert({
        where: { key: 'PROJECTHUB_CREATOR' },
        update: {},
        create: {
            key: 'PROJECTHUB_CREATOR',
            name: 'ProjectHub Creator Plans',
            description: 'Subscription tiers for ProjectHub creators (commission rate, listing caps, featured credits)',
        },
    })

    const plans = [
        {
            code: 'PH_FREE',
            name: 'ProjectHub Free',
            price: 0,
            billingCycle: 'MONTHLY',
            entitlements: {
                commissionRate: 20,
                maxActiveListings: 5,
                bidsPerMonth: 10,
                featuredCreditsPerMonth: 0,
            },
        },
        {
            code: 'PH_PRO',
            name: 'ProjectHub Pro',
            price: 5000, // NGN — adjust to whatever you're actually charging
            billingCycle: 'MONTHLY',
            entitlements: {
                commissionRate: 17,
                maxActiveListings: 25,
                bidsPerMonth: 50,
                featuredCreditsPerMonth: 1,
            },
        },
        {
            code: 'PH_ELITE',
            name: 'ProjectHub Elite',
            price: 12000,
            billingCycle: 'MONTHLY',
            entitlements: {
                commissionRate: 15,
                maxActiveListings: null, // unlimited
                bidsPerMonth: null,
                featuredCreditsPerMonth: 3,
            },
        },
    ]

    for (const p of plans) {
        const plan = await prisma.plan.upsert({
            where: { code: p.code },
            update: { name: p.name, price: p.price, billingCycle: p.billingCycle, subscriptionProductId: product.id },
            create: {
                code: p.code,
                name: p.name,
                price: p.price,
                billingCycle: p.billingCycle,
                subscriptionProductId: product.id,
                features: {}, // legacy field, unused going forward — kept only because it's non-nullable
            },
        })

        for (const [key, value] of Object.entries(p.entitlements)) {
            await prisma.planEntitlement.upsert({
                where: { planId_key: { planId: plan.id, key } },
                update: {
                    valueType: 'NUMBER',
                    numberValue: value === null ? null : Number(value),
                },
                create: {
                    planId: plan.id,
                    key,
                    valueType: 'NUMBER',
                    numberValue: value === null ? null : Number(value),
                },
            })
        }

        console.log(`✅ Seeded plan: ${p.code}`)
    }
}

main().catch(console.error).finally(() => prisma.$disconnect())