// types/plans.ts

export interface PlanEntitlement {
  id?: string;
  planId?: string;

  key: string;

  valueType:
    | 'NUMBER'
    | 'BOOLEAN'
    | 'STRING'
    | 'JSON';

  numberValue: number | null;
  booleanValue: boolean | null;
  stringValue: string | null;
  jsonValue: any;
}

export interface SubscriptionProduct {
  id: string;
  key: string;
  name: string;

  description?: string | null;

  isActive: boolean;

  createdAt?: string;
  updatedAt?: string;
}

export interface Plan {
  id: string;

  name: string;
  code: string;

  description?: string | null;

  // Prisma Decimal may arrive from the API as a string
  price: number | string;

  billingCycle: string;

  features?: Record<string, any> | any;

  isActive: boolean;

  subscriptionProductId?: string | null;

  subscriptionProduct?:
    | SubscriptionProduct
    | null;

  planEntitlements?: PlanEntitlement[];

  createdAt: string;
  updatedAt: string;
}

export interface CreatePlanDto {
  name: string;

  code: string;

  description?: string;

  price: number;

  billingCycle: string;

  features?: Record<string, any>;

  isActive?: boolean;

  /**
   * The product this plan belongs to.
   *
   * Example:
   * CBT_SECTOR_ACCESS
   *
   * The frontend sends the PRODUCT ID,
   * not the product key.
   */
  subscriptionProductId: string;
}

export interface UpdatePlanDto
  extends Partial<CreatePlanDto> {}