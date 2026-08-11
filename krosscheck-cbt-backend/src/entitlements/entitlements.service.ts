// src/entitlements/entitlements.service.ts

import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface EntitlementScope {
    userId?: string;
    orgId?: string;
    productKey: string;
    resourceType?: string;
    resourceId?: string;
}

@Injectable()
export class EntitlementsService {
    constructor(private prisma: PrismaService) {}

    async getActiveSubscription(scope: EntitlementScope) {
        const { userId, orgId, productKey, resourceType, resourceId } = scope;
        return this.prisma.subscription.findFirst({
            where: {
                status: 'ACTIVE',
                endDate: { gt: new Date() },
                ...(userId ? { userId } : {}),
                ...(orgId ? { orgId } : {}),
                resourceType: resourceType ?? null,
                resourceId: resourceId ?? null,
                plan: { subscriptionProduct: { key: productKey } },
            },
            include: { plan: { include: { planEntitlements: true, subscriptionProduct: true } } },
            orderBy: { plan: { price: 'desc' } },
        });
    }

    async getValue<T = any>(scope: EntitlementScope, key: string, fallback: T): Promise<T> {
        const sub = await this.getActiveSubscription(scope);
        const ent = sub?.plan.planEntitlements.find((e) => e.key === key);
        if (!ent) return fallback;
        switch (ent.valueType) {
            case 'NUMBER': return (ent.numberValue ?? fallback) as T;
            case 'BOOLEAN': return (ent.booleanValue ?? fallback) as T;
            case 'STRING': return (ent.stringValue ?? fallback) as T;
            case 'JSON': return (ent.jsonValue ?? fallback) as T;
            default: return fallback;
        }
    }

    async hasFeature(scope: EntitlementScope, key: string): Promise<boolean> {
        return this.getValue(scope, key, false);
    }

    async getPlanCode(scope: EntitlementScope): Promise<string | null> {
        const sub = await this.getActiveSubscription(scope);
        return sub?.plan.code ?? null;
    }

    async assertWithinLimit(scope: EntitlementScope, key: string, currentCount: number) {
        const limit = await this.getValue<number | null>(scope, key, null);
        if (limit !== null && currentCount >= limit) {
            throw new BadRequestException(
                `You've reached your plan's limit (${limit}) for ${key}. Upgrade your plan to add more.`,
            );
        }
    }
}