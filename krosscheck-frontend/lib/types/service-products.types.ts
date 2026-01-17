// src/lib/types/service-products.types.ts
// This ensures our frontend enums match backend Prisma enums

export enum AggregatorType {
  VTPASS = 'VTPASS',
  // Add other aggregators from your Prisma schema
  OTHER = 'OTHER',
}

export enum CommissionType {
  FLAT = 'FLAT',
  PERCENTAGE = 'PERCENTAGE',
}

export type ServiceProductFilters = {
  isActive?: boolean;
  aggregator?: AggregatorType;
  search?: string;
};

export type ServiceVariationFilters = {
  productId?: string;
  isActive?: boolean;
  fixedPrice?: boolean;
  search?: string;
};

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}