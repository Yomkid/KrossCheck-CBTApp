// types/plan.types.ts
export interface Plan {
  id: string;
  name: string;
  code: string;
  price: number;
  billingCycle: 'monthly' | 'yearly' | 'weekly' | 'daily';
  description?: string;
  features?: any;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlanDto {
  name: string;
  code: string;
  price: number;
  billingCycle: string;
  description?: string;
}

export interface UpdatePlanDto {
  name?: string;
  code?: string;
  price?: number;
  billingCycle?: string;
  description?: string;
  isActive?: boolean;
}