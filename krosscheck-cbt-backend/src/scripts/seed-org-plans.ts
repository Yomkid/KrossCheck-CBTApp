import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const product = await prisma.subscriptionProduct.upsert({
        where: { key: 'PLATFORM_ORG' },
        update: {},
        create: { key: 'PLATFORM_ORG', name: 'Organization Plans' },
    })

    const plans = [
        {
            code: 'ORG_STARTER',
            name: 'Starter',
            price: 15000, // NGN/month — placeholder, edit via PlansService anytime
            billingCycle: 'MONTHLY',
            entitlements: { maxStudents: 50, maxStaff: 5, maxSectors: 3, moduleElearning: false, moduleAcademicRecords: false },
        },
        {
            code: 'ORG_GROWTH',
            name: 'Growth',
            price: 45000,
            billingCycle: 'MONTHLY',
            entitlements: { maxStudents: 500, maxStaff: 25, maxSectors: 15, moduleElearning: false, moduleAcademicRecords: true },
        },
        {
            code: 'ORG_ENTERPRISE',
            name: 'Enterprise',
            price: 120000,
            billingCycle: 'MONTHLY',
            entitlements: { maxStudents: null, maxStaff: null, maxSectors: null, moduleElearning: true, moduleAcademicRecords: true },
        },
    ]

    for (const p of plans) {
        const plan = await prisma.plan.upsert({
            where: { code: p.code },
            update: { name: p.name, price: p.price, billingCycle: p.billingCycle, subscriptionProductId: product.id },
            create: { code: p.code, name: p.name, price: p.price, billingCycle: p.billingCycle, subscriptionProductId: product.id, features: {} },
        })

        for (const [key, value] of Object.entries(p.entitlements)) {
            const isBoolean = typeof value === 'boolean'
            await prisma.planEntitlement.upsert({
                where: { planId_key: { planId: plan.id, key } },
                update: isBoolean
                    ? { valueType: 'BOOLEAN', booleanValue: value, numberValue: null }
                    : { valueType: 'NUMBER', numberValue: value === null ? null : Number(value) },
                create: isBoolean
                    ? { planId: plan.id, key, valueType: 'BOOLEAN', booleanValue: value }
                    : { planId: plan.id, key, valueType: 'NUMBER', numberValue: value === null ? null : Number(value) },
            })
        }
        console.log(`✅ Seeded ${p.code}`)
    }
}

main().catch(console.error).finally(() => prisma.$disconnect())