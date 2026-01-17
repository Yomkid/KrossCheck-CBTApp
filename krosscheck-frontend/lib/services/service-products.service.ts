// src/lib/services/service-products.service.ts
import apiClient from '@/lib/api/client';

// ==================== ENUMS ====================
export enum AggregatorType {
  VTPASS = 'VTPASS',
  OTHER = 'OTHER', // Add more as needed
}

export enum CommissionType {
  FLAT = 'FLAT',
  PERCENTAGE = 'PERCENTAGE',
}

// ==================== INTERFACES ====================
export interface ServiceProduct {
  id: string;
  code: string;
  name: string;
  description?: string;
  activeAggregator: AggregatorType;
  isActive: boolean;
  defaultCommissionType?: CommissionType;
  defaultCommissionValue?: number;
  defaultAgentCommissionRate?: number;
  createdAt: string;
  updatedAt: string;
  variations?: ServiceVariation[];
  // Add other fields from your Prisma model
}

export interface ServiceVariation {
  id: string;
  productId: string;
  variationCode: string;
  name: string;
  aggregatorPrice: number;
  sellingPrice: number;
  fixedPrice: boolean;
  isActive: boolean;
  commissionType?: CommissionType;
  commissionValue?: number;
  agentCommissionRate?: number;
  profit?: number; // Calculated: sellingPrice - aggregatorPrice
  createdAt: string;
  updatedAt: string;
  product?: ServiceProduct;
}

export interface ServiceProductAnalytics {
  productId: string;
  period: string;
  totalTransactions?: number;
  totalRevenue?: number;
  totalProfit?: number;
  commissionPaid?: number;
  topVariations?: Array<{
    variationId: string;
    name: string;
    transactionCount: number;
    revenue: number;
  }>;
  dailyStats?: Array<{
    date: string;
    transactions: number;
    revenue: number;
  }>;
}

export interface ServiceProductSummary {
  totalProducts: number;
  activeProducts: number;
  totalVariations: number;
  activeVariations: number;
  totalRevenue?: number;
  totalCommission?: number;
  topPerformingProducts?: Array<{
    productId: string;
    name: string;
    revenue: number;
    transactionCount: number;
  }>;
}

export interface CreateServiceProductDto {
  code: string;
  name: string;
  description?: string;
  activeAggregator: AggregatorType;
}

export interface UpdateServiceProductDto {
  code?: string;
  name?: string;
  description?: string;
  activeAggregator?: AggregatorType;
  isActive?: boolean;
  defaultCommissionType?: CommissionType;
  defaultCommissionValue?: number;
  defaultAgentCommissionRate?: number;
}

export interface CreateServiceVariationDto {
  variationCode: string;
  name: string;
  aggregatorPrice: number;
  sellingPrice: number;
  fixedPrice: boolean;
}

export interface UpdateServiceVariationDto {
  name?: string;
  aggregatorPrice?: number;
  sellingPrice?: number;
  fixedPrice?: boolean;
  isActive?: boolean;
}

export interface BulkPriceUpdateDto {
  percentage: number;
  isIncrease: boolean;
}

export interface CommissionUpdateDto {
  commissionType?: CommissionType;
  commissionValue?: number;
  agentCommissionRate?: number;
}

export interface ProductCommissionUpdateDto {
  defaultCommissionType?: CommissionType;
  defaultCommissionValue?: number;
  defaultAgentCommissionRate?: number;
}

// ==================== SERVICE ====================
export const serviceProductsService = {
  // ========== PRODUCT CRUD OPERATIONS ==========

  /**
   * Create a new service product
   */
  async createProduct(productData: CreateServiceProductDto): Promise<ServiceProduct> {
    const { data } = await apiClient.post('/service-products', productData);
    return data;
  },

  /**
   * Get all service products
   */
  async getAllProducts(): Promise<ServiceProduct[]> {
    const { data } = await apiClient.get('/service-products');
    return data;
  },

  /**
   * Get products summary for dashboard
   */
  async getProductsSummary(): Promise<ServiceProductSummary> {
    const { data } = await apiClient.get('/service-products/summary');
    return data;
  },

  /**
   * Get single product by ID
   */
  async getProduct(productId: string): Promise<ServiceProduct> {
    const { data } = await apiClient.get(`/service-products/${productId}`);
    return data;
  },

  /**
   * Get product analytics
   */
  async getProductAnalytics(
    productId: string, 
    days: number = 30
  ): Promise<ServiceProductAnalytics> {
    const { data } = await apiClient.get(`/service-products/${productId}/analytics`, {
      params: { days }
    });
    return data;
  },

  /**
   * Update product
   */
  async updateProduct(
    productId: string, 
    updateData: UpdateServiceProductDto
  ): Promise<ServiceProduct> {
    const { data } = await apiClient.patch(`/service-products/${productId}`, updateData);
    return data;
  },

  /**
   * Toggle product active status
   */
  async toggleProduct(
    productId: string, 
    isActive: boolean
  ): Promise<ServiceProduct> {
    const { data } = await apiClient.patch(`/service-products/${productId}/toggle`, { isActive });
    return data;
  },

  /**
   * Delete product
   */
  async deleteProduct(productId: string): Promise<void> {
    await apiClient.delete(`/service-products/${productId}`);
  },

  // ========== VARIATION CRUD OPERATIONS ==========

  /**
   * Add variation to product
   */
  async addVariation(
    productId: string, 
    variationData: CreateServiceVariationDto
  ): Promise<ServiceVariation> {
    const { data } = await apiClient.post(`/service-products/${productId}/variations`, variationData);
    return data;
  },

  /**
   * Update variation
   */
  async updateVariation(
    variationId: string, 
    updateData: UpdateServiceVariationDto
  ): Promise<ServiceVariation> {
    const { data } = await apiClient.patch(`/service-products/variations/${variationId}`, updateData);
    return data;
  },

  /**
   * Toggle variation active status
   */
  async toggleVariation(
    variationId: string, 
    isActive: boolean
  ): Promise<ServiceVariation> {
    const { data } = await apiClient.patch(`/service-products/variations/${variationId}/toggle`, { isActive });
    return data;
  },

  /**
   * Delete variation
   */
  async deleteVariation(variationId: string): Promise<void> {
    await apiClient.delete(`/service-products/variations/${variationId}`);
  },

  // ========== BULK OPERATIONS ==========

  /**
   * Bulk update selling prices for a product's variations
   */
  async bulkUpdateSellingPrices(
    productId: string, 
    bulkData: BulkPriceUpdateDto
  ): Promise<{ updatedCount: number }> {
    const { data } = await apiClient.post(`/service-products/${productId}/bulk-price`, bulkData);
    return data;
  },

  // ========== AGGREGATOR SYNC ==========

  /**
   * Sync prices with aggregator (default: VTPASS)
   */
  async syncAggregatorPrices(
    productCode: string,
    aggregator?: AggregatorType
  ): Promise<{ synced: boolean; updatedVariations: number }> {
    const endpoint = aggregator 
      ? `/service-products/${productCode}/sync/${aggregator}`
      : `/service-products/${productCode}/sync`;
    
    const { data } = await apiClient.post(endpoint);
    return data;
  },

  // ========== COMMISSION MANAGEMENT ==========

  /**
   * Update variation commission settings
   */
  async updateVariationCommission(
    variationId: string,
    commissionData: CommissionUpdateDto
  ): Promise<ServiceVariation> {
    const { data } = await apiClient.patch(`/service-products/variations/${variationId}/commission`, commissionData);
    return data;
  },

  /**
   * Update product default commission settings
   */
  async updateProductDefaultCommission(
    productId: string,
    commissionData: ProductCommissionUpdateDto
  ): Promise<ServiceProduct> {
    const { data } = await apiClient.patch(`/service-products/${productId}/default-commission`, commissionData);
    return data;
  },

  // ========== UTILITY METHODS ==========

  /**
   * Calculate profit for a variation
   */
  calculateProfit(variation: ServiceVariation): number {
    return variation.sellingPrice - variation.aggregatorPrice;
  },

  /**
   * Calculate commission for a variation
   */
  calculateCommission(variation: ServiceVariation): {
    totalCommission: number;
    agentCommission: number;
    systemCommission: number;
  } {
    const profit = this.calculateProfit(variation);
    
    if (!variation.commissionType || !variation.commissionValue || !variation.agentCommissionRate) {
      return {
        totalCommission: 0,
        agentCommission: 0,
        systemCommission: 0,
      };
    }

    let totalCommission = 0;
    
    if (variation.commissionType === CommissionType.FLAT) {
      totalCommission = Math.min(variation.commissionValue, profit);
    } else if (variation.commissionType === CommissionType.PERCENTAGE) {
      totalCommission = profit * (variation.commissionValue / 100);
    }

    const agentCommission = totalCommission * (variation.agentCommissionRate / 100);
    const systemCommission = totalCommission - agentCommission;

    return {
      totalCommission,
      agentCommission,
      systemCommission,
    };
  },

  /**
   * Format price for display
   */
  formatPrice(amount: number): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(amount);
  },

  /**
   * Calculate example commissions for documentation
   */
  getCommissionExamples(): Array<{
    title: string;
    description: string;
    sellingPrice: number;
    aggregatorPrice: number;
    profit: number;
    commissionType: CommissionType;
    commissionValue: number;
    agentRate: number;
    totalCommission: number;
    agentCommission: number;
    systemCommission: number;
    remainingProfit?: number;
  }> {
    return [
      {
        title: "Example 1: Percentage Commission",
        description: "JAMB UTME (with mock)",
        sellingPrice: 8000,
        aggregatorPrice: 7700,
        profit: 300,
        commissionType: CommissionType.PERCENTAGE,
        commissionValue: 100,
        agentRate: 33,
        totalCommission: 300,
        agentCommission: 99,
        systemCommission: 201,
        remainingProfit: 0,
      },
      {
        title: "Example 2: Flat Commission",
        description: "WAEC Result Checker",
        sellingPrice: 3000,
        aggregatorPrice: 2500,
        profit: 500,
        commissionType: CommissionType.FLAT,
        commissionValue: 200,
        agentRate: 40,
        totalCommission: 200,
        agentCommission: 80,
        systemCommission: 120,
        remainingProfit: 300,
      },
    ];
  },

  /**
   * Get aggregator options
   */
  getAggregatorOptions(): Array<{ value: AggregatorType; label: string }> {
    return [
      { value: AggregatorType.VTPASS, label: 'VTPass' },
      // Add more aggregators as needed
    ];
  },

  /**
   * Get commission type options
   */
  getCommissionTypeOptions(): Array<{ value: CommissionType; label: string }> {
    return [
      { value: CommissionType.FLAT, label: 'Flat Amount' },
      { value: CommissionType.PERCENTAGE, label: 'Percentage' },
    ];
  },

  /**
   * Validate product code format
   */
  validateProductCode(code: string): { isValid: boolean; message?: string } {
    if (!code || code.length < 2 || code.length > 20) {
      return {
        isValid: false,
        message: 'Product code must be between 2 and 20 characters',
      };
    }
    
    if (!/^[A-Z0-9_-]+$/i.test(code)) {
      return {
        isValid: false,
        message: 'Product code can only contain letters, numbers, hyphens, and underscores',
      };
    }
    
    return { isValid: true };
  },

  /**
   * Validate variation code format
   */
  validateVariationCode(code: string): { isValid: boolean; message?: string } {
    if (!code || code.length < 2 || code.length > 50) {
      return {
        isValid: false,
        message: 'Variation code must be between 2 and 50 characters',
      };
    }
    
    if (!/^[A-Z0-9_-]+$/i.test(code)) {
      return {
        isValid: false,
        message: 'Variation code can only contain letters, numbers, hyphens, and underscores',
      };
    }
    
    return { isValid: true };
  },

  /**
   * Calculate price after bulk update
   */
  calculateBulkPrice(
    currentPrice: number,
    percentage: number,
    isIncrease: boolean
  ): number {
    const multiplier = isIncrease 
      ? 1 + (percentage / 100)
      : 1 - (percentage / 100);
    
    return Math.round(currentPrice * multiplier);
  },

  /**
   * Generate product status badge info
   */
  getProductStatusInfo(product: ServiceProduct): {
    color: string;
    label: string;
    description: string;
  } {
    if (!product.isActive) {
      return {
        color: 'red',
        label: 'Inactive',
        description: 'Product is not available for purchase',
      };
    }
    
    if (product.variations?.some(v => v.isActive)) {
      return {
        color: 'green',
        label: 'Active',
        description: 'Product is available for purchase',
      };
    }
    
    return {
      color: 'yellow',
      label: 'No Active Variations',
      description: 'Product is active but has no active variations',
    };
  },

  /**
   * Get variation status badge info
   */
  getVariationStatusInfo(variation: ServiceVariation): {
    color: string;
    label: string;
    description: string;
  } {
    if (!variation.isActive) {
      return {
        color: 'red',
        label: 'Inactive',
        description: 'Variation is not available for purchase',
      };
    }
    
    return {
      color: 'green',
      label: 'Active',
      description: 'Variation is available for purchase',
    };
  },
};