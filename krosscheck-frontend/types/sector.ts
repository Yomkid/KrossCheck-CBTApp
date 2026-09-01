export enum SectorType {
  GENERAL = 'GENERAL',
  ORGANIZATION = 'ORGANIZATION',
  PREMIUM = 'PREMIUM'
}

export interface Sector {
  createdBy: any;
  id: string;
  name: string;
  code: string;
  description?: string;
  type: SectorType;
  isPremium?: boolean;
  isRestricted?: boolean;
  isActive?: boolean;
  subscriberCount?: number;
  examCount?: number;
  imageId?: string; // Upload ID
  imageUrl?: string; // Derived from upload relation
  requiredPlanId?: string | null;

  requiredPlan?: {
    id: string;
    name: string;
    code: string;
    price: string | number;
    billingCycle: string;
    isActive: boolean;
  } | null;
  createdAt?: string;
  updatedAt?: string;
  orgId?: string | null;
}

export interface CreateSectorDto {
  name: string;
  code: string;
  type: SectorType;
  description?: string;
  orgId?: string | null;
  isPremium?: boolean;
  isRestricted?: boolean;
  imageId?: string; // Store upload ID instead of URL
}

export interface UpdateSectorDto {
  name?: string;
  code?: string;
  description?: string;
  type?: SectorType;
  isPremium?: boolean;
  isRestricted?: boolean;
  isActive?: boolean;
  imageId?: string; // Store upload ID instead of URL
}