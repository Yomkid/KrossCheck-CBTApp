// src/types/services.ts

export interface BackendError {
  statusCode: number;
  message: string;
  details?: string;
}

// Purchase Request DTOs (matches backend DTOs)
export interface PurchaseServiceDto {
  service: string;
  variationCode: string;
  phone: string;
  email?: string;
  profileId?: string;
  payWithWallet?: boolean;
  quantity?: number;
  agentId?: string;
  customerName?: string;
  callbackUrl?: string; // 👈 Add this
}

export interface GuestPurchaseDto {
  service: string;
  variationCode: string;
  phone: string;
  email?: string;
  profileId?: string;
  payWithWallet?: boolean;
  quantity?: number;
  customerName?: string;
  callbackUrl?: string; // 👈 Add this
}

export interface VerifyProfileDto {
  service: string;
  profileId: string;
  variationCode?: string;
}

// Backend Response Types
export interface PaymentInitResponse {
  requiresPayment: true;
  paymentUrl: string;
  reference: string;
  accessCode: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  message: string;
}

export interface PurchaseSuccessResponse {
  success: true;
  reference: string;
  service: string;
  serviceName: string;
  variation: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  amountPaid: number;
  pins: Array<{
    pin: string;
    serial?: string;
    index: number;
  }>;
  profileCode?: string;
  customerName?: string;
  aggregatorReference?: string;
  vendedPinIds?: string[];
  message?: string;
}

export type PurchaseResponse = PaymentInitResponse | PurchaseSuccessResponse;

export interface ProfileVerificationResponse {
  valid: boolean;
  message: string;
  profileId?: string;
  customerName?: string;
  phone?: string;
  email?: string;
}

export interface ProfileCheckResponse {
  used: boolean;
  message: string;
  canProceed: boolean;
  warning?: string;
  details?: {
    reference: string;
    createdAt: string;
    variationName: string;
  };
}

export interface PaymentStatusResponse {
  status: 'PENDING' | 'PAID' | 'VENDED' | 'FAILED' | 'pending' | 'completed' | 'success' | 'failed';
  reference?: string;
  pin?: string;
  serial?: string;
  service?: string;
  variation?: string;
  amount?: number;
  message?: string;
  data?: any;
}

export interface PaymentCallbackResponse {
  success: boolean;
  status: 'completed' | 'pending';
  reference: string;
  service?: string;
  variation?: string;
  message: string;
}

// Vended Pin from database
export interface VendedPin {
  id: string;
  reference: string;
  userId?: string;
  service: string;
  variation: string;
  phone: string;
  email?: string;
  amount: number;
  pin?: string;
  serialNumber?: string;
  status: 'PENDING' | 'PAID' | 'VENDED' | 'FAILED';
  profileCode?: string;
  customerName?: string;
  quantity: number;
  createdAt: string;
  ServiceProduct?: {
    name: string;
    code: string;
  };
  ServiceVariation?: {
    name: string;
    variationCode: string;
  };
}

// Service Types
export interface ServiceProduct {
  id: string;
  code: string;
  name: string;
  description?: string;
  activeAggregator: string;
  isActive: boolean;
  variations?: ServiceVariation[];
}

export interface ServiceVariation {
  id: string;
  variationCode: string;
  name: string;
  aggregatorPrice: number;
  sellingPrice: number;
  fixedPrice: boolean;
  isActive: boolean;
}

// User-facing types (hide internal info)
export interface PublicServiceProduct {
  id: string;
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  variations?: PublicServiceVariation[];
}

export interface PublicServiceVariation {
  id: string;
  variationCode: string;
  name: string;
  sellingPrice: number;
  isActive: boolean;
  fixedPrice: boolean;
}

// Service Icon Configuration
// Using 'any' for icon to avoid importing lucide-react in types
// The actual type will be enforced in the service file
export interface ServiceIconConfig {
  image?: string; // URL to image
  icon: any; // Lucide React icon component (typed as 'any' to avoid dependency)
  color: string; // Tailwind color class
}

// Extended interface for marketplace with UI properties
export interface MarketplaceService extends PublicServiceProduct {
  // UI-only properties
  icon?: string;
  category?: string;
  cheapestPrice?: number;
  mostPopular?: boolean;
  metadata?: {
    deliveryTime: string;
    supportHours: string;
    reliability: string;
  };
}

// For services that come from API with icon/category
export interface ApiServiceProduct extends PublicServiceProduct {
  icon?: string;
  category?: string;
  metadata?: {
    deliveryTime: string;
    supportHours: string;
    reliability: string;
  };
}