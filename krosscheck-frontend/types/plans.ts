// types/plans.ts
export interface Plan {
  id: string;
  name: string;
  code: string;
  description?: string;
  price: number; // Decimal converted to number
  billingCycle: string;
  features: Record<string, any>;
  isActive: boolean;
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
}

export interface UpdatePlanDto extends Partial<CreatePlanDto> {}