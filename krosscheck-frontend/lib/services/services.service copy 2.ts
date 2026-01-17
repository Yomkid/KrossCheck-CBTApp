// src/lib/services/services.service.ts - UPDATED VERSION
import apiClient from '@/lib/api/client';

// ==================== INTERFACES ====================

// Backend-aligned interfaces
export interface PurchaseRequest {
  service: string;          // Service code e.g., 'JAMB'
  variationCode: string;    // Variation code e.g., 'utme'
  phone: string;           // Customer phone number
  email?: string;          // Customer email (optional)
  profileId?: string;      // For JAMB: profile ID
  payWithWallet?: boolean; // Use wallet balance (default: true for auth users)
  quantity?: number;       // Number of units (default: 1)
  agentId?: string;        // Agent ID if applicable
  customerName?: string;   // Customer name
}

export interface GuestPurchaseRequest extends Omit<PurchaseRequest, 'agentId'> {
  // Guests don't have agentId
}

export interface VerifyProfileRequest {
  service: string;        // 'JAMB'
  profileId: string;      // Profile code to verify
  variationCode?: string; // Optional variation code
}

// Backend response for card payment initialization
export interface PaymentInitResponse {
  requiresPayment: boolean;
  paymentUrl: string;
  reference: string;
  accessCode: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  message: string;
}

// Backend response for successful purchase (wallet or after card payment)
export interface PurchaseSuccessResponse {
  success: boolean;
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

// Combined response type for purchase calls
export type PurchaseResponse = 
  | (PaymentInitResponse & { success?: never }) 
  | (PurchaseSuccessResponse & { requiresPayment?: never });

// Vended Pin interface (from database)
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
  status: 'pending' | 'completed';
  reference?: string;
  pin?: string;
  serial?: string;
  service?: string;
  variation?: string;
  message?: string;
}

export interface PaymentCallbackResponse {
  success: boolean;
  status: 'completed' | 'pending';
  reference: string;
  service?: string;
  variation?: string;
  message: string;
}

// ==================== SERVICE ====================
export const servicesService = {
  // ========== PUBLIC ENDPOINTS ==========

  /**
   * Get marketplace services (user-facing, hides internal info)
   */
  async getMarketplaceServices(): Promise<any[]> {
    try {
      const { data } = await apiClient.get('/services');
      return data;
    } catch (error) {
      console.error('Failed to fetch marketplace services:', error);
      throw error;
    }
  },

  /**
   * Get service details for users
   */
  async getServiceDetailsForUsers(
    code: string,
    variationCode?: string
  ): Promise<any> {
    try {
      const { data } = await apiClient.get(`/services/${code}/details`, {
        params: { variationCode }
      });
      return data;
    } catch (error) {
      console.error('Failed to fetch service details:', error);
      throw error;
    }
  },

  /**
   * Verify JAMB profile before purchase
   */
  async verifyProfile(request: VerifyProfileRequest): Promise<{
    valid: boolean;
    message: string;
    profileId?: string;
    customerName?: string;
    phone?: string;
    email?: string;
    data?: any;
  }> {
    try {
      const { data } = await apiClient.post('/services/verify-profile', request);
      return data;
    } catch (error: any) {
      console.error('Profile verification failed:', error);
      
      // Rethrow backend error
      if (error.response?.data) {
        throw new Error(error.response.data.message || 'Profile verification failed');
      }
      throw error;
    }
  },

  /**
   * Check if profile has been used before
   */
  async checkProfileUsage(profileId: string): Promise<ProfileCheckResponse> {
    try {
      const { data } = await apiClient.get(`/services/check-profile/${profileId}`);
      return data;
    } catch (error) {
      console.error('Failed to check profile usage:', error);
      throw error;
    }
  },

  // ========== AUTHENTICATED USER ENDPOINTS ==========

  /**
   * Purchase service (authenticated user)
   * Returns: PaymentInitResponse (for card) OR PurchaseSuccessResponse (for wallet)
   */
  async purchaseService(request: PurchaseRequest): Promise<PurchaseResponse> {
    try {
      const { data } = await apiClient.post('/services/purchase', {
        ...request,
        payWithWallet: request.payWithWallet ?? true, // Default to wallet for auth users
        quantity: request.quantity ?? 1,
      });
      return data;
    } catch (error: any) {
      console.error('Purchase failed:', error);
      
      // Format backend error properly
      if (error.response?.data) {
        const backendError = error.response.data;
        if (backendError.message && backendError.statusCode) {
          throw new Error(`${backendError.message}: ${backendError.details || ''}`);
        }
        throw new Error(backendError.message || 'Purchase failed');
      }
      throw error;
    }
  },

  /**
   * Get user's purchase history
   */
  async getMyPurchases(): Promise<VendedPin[]> {
    try {
      const { data } = await apiClient.get('/services/my-purchases');
      return data;
    } catch (error) {
      console.error('Failed to fetch purchases:', error);
      throw error;
    }
  },

  /**
   * Get PIN details by reference
   */
  async getPinByReference(reference: string): Promise<VendedPin> {
    try {
      const { data } = await apiClient.get(`/services/pin/${reference}`);
      return data;
    } catch (error) {
      console.error('Failed to fetch PIN:', error);
      throw error;
    }
  },

  /**
   * Check payment status
   */
  async checkPaymentStatus(reference: string): Promise<PaymentStatusResponse> {
    try {
      const { data } = await apiClient.get(`/services/payment-status/${reference}`);
      return data;
    } catch (error) {
      console.error('Failed to check payment status:', error);
      throw error;
    }
  },

  // ========== GUEST ENDPOINTS ==========

  /**
   * Purchase service as guest (always card payment)
   * Returns: PaymentInitResponse
   */
  async guestPurchase(request: GuestPurchaseRequest): Promise<PurchaseResponse> {
    try {
      const { data } = await apiClient.post('/services/guest/purchase', {
        ...request,
        payWithWallet: false, // Guests always pay with card
        quantity: request.quantity ?? 1,
      });
      return data;
    } catch (error: any) {
      console.error('Guest purchase failed:', error);
      
      if (error.response?.data) {
        const backendError = error.response.data;
        throw new Error(`${backendError.message}: ${backendError.details || ''}`);
      }
      throw error;
    }
  },

  // ========== AGENT ENDPOINTS ==========

  /**
   * Purchase service as agent
   */
  async agentPurchase(request: PurchaseRequest): Promise<PurchaseResponse> {
    try {
      const { data } = await apiClient.post('/services/agent/purchase', {
        ...request,
        payWithWallet: request.payWithWallet ?? true,
        quantity: request.quantity ?? 1,
      });
      return data;
    } catch (error: any) {
      console.error('Agent purchase failed:', error);
      
      if (error.response?.data) {
        const backendError = error.response.data;
        throw new Error(`${backendError.message}: ${backendError.details || ''}`);
      }
      throw error;
    }
  },

  // ========== PAYMENT & CALLBACK ==========

  /**
   * Handle payment callback from Paystack
   */
  async paymentCallback(reference: string): Promise<PaymentCallbackResponse> {
    try {
      const { data } = await apiClient.get('/services/payment-callback', {
        params: { reference }
      });
      return data;
    } catch (error) {
      console.error('Payment callback failed:', error);
      throw error;
    }
  },

  // ========== ADMIN ENDPOINTS ==========

  /**
   * Retry failed purchase (admin only)
   */
  async retryFailedPurchase(reference: string): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      const { data } = await apiClient.post(`/services/admin/retry-failed-purchase/${reference}`);
      return data;
    } catch (error) {
      console.error('Failed to retry purchase:', error);
      throw error;
    }
  },

  /**
   * Get failed purchases (admin only)
   */
  async getFailedPurchases(resolved?: boolean): Promise<any[]> {
    try {
      const { data } = await apiClient.get('/services/admin/failed-purchases', {
        params: { resolved }
      });
      return data;
    } catch (error) {
      console.error('Failed to fetch failed purchases:', error);
      throw error;
    }
  },

  /**
   * Get purchase health metrics (admin only)
   */
  async getPurchaseHealth(): Promise<any> {
    try {
      const { data } = await apiClient.get('/services/admin/purchase-health');
      return data;
    } catch (error) {
      console.error('Failed to fetch purchase health:', error);
      throw error;
    }
  },

  // ========== UTILITY METHODS ==========

  /**
   * Check if current user is admin (for conditional rendering)
   */
  isAdminView(): boolean {
    // Implement based on your auth system
    return false;
  },

  /**
   * Format service name for display
   */
  formatServiceName(code: string, name: string): string {
    const abbreviations: Record<string, string> = {
      'JAMB': 'JAMB',
      'WAEC': 'WAEC',
      'NECO': 'NECO',
      'NABTEB': 'NABTEB',
      'AIRTIME': 'Airtime',
      'DATA': 'Data',
      'ELECTRICITY': 'Electricity',
      'TV': 'TV',
    };
    return abbreviations[code] || name;
  },

  /**
   * Get service icon
   */
  getServiceIcon(code: string): string {
    const icons: Record<string, string> = {
      'JAMB': '🎓',
      'WAEC': '📚',
      'NECO': '📖',
      'NABTEB': '📝',
      'AIRTIME': '📱',
      'DATA': '📶',
      'ELECTRICITY': '💡',
      'TV': '📺',
    };
    return icons[code] || '🛒';
  },

  /**
   * Get service category
   */
  getServiceCategory(code: string): string {
    if (['JAMB', 'WAEC', 'NECO', 'NABTEB'].includes(code)) {
      return 'education';
    } else if (['AIRTIME', 'DATA'].includes(code)) {
      return 'telecom';
    } else if (['ELECTRICITY', 'TV'].includes(code)) {
      return 'utilities';
    }
    return 'other';
  },

  /**
   * Validate phone number
   */
  validatePhoneNumber(phone: string): { isValid: boolean; message?: string } {
    if (!phone) {
      return { isValid: false, message: 'Phone number is required' };
    }

    const digits = phone.replace(/\D/g, '');
    
    if (digits.length !== 11) {
      return { isValid: false, message: 'Phone number must be 11 digits' };
    }

    if (!digits.startsWith('0')) {
      return { isValid: false, message: 'Phone number must start with 0' };
    }

    return { isValid: true };
  },

  /**
   * Validate JAMB profile ID
   */
  validateProfileId(profileId: string): { isValid: boolean; message?: string } {
    if (!profileId || profileId.trim().length < 10) {
      return { isValid: false, message: 'Profile ID must be at least 10 characters' };
    }

    const trimmed = profileId.trim();
    if (trimmed.length > 15) {
      return { isValid: false, message: 'Profile ID must not exceed 15 characters' };
    }

    if (!/^[A-Z0-9]+$/i.test(trimmed)) {
      return { isValid: false, message: 'Profile ID can only contain letters and numbers' };
    }

    return { isValid: true };
  },

  /**
   * Calculate total amount
   */
  calculateTotal(price: number, quantity: number): number {
    return price * quantity;
  },

  /**
   * Get status badge info
   */
  getStatusInfo(status: string): {
    color: string;
    label: string;
    description: string;
  } {
    const statusMap: Record<string, any> = {
      'PENDING': { color: 'yellow', label: 'Pending', description: 'Awaiting payment' },
      'PAID': { color: 'blue', label: 'Paid', description: 'Payment confirmed' },
      'VENDED': { color: 'green', label: 'Delivered', description: 'PIN delivered' },
      'FAILED': { color: 'red', label: 'Failed', description: 'Purchase failed' },
    };
    return statusMap[status] || { color: 'gray', label: 'Unknown', description: 'Unknown status' };
  },

  /**
   * Generate receipt for purchase
   */
  generateReceipt(pin: VendedPin): string {
    const date = new Date(pin.createdAt).toLocaleString();
    return `
====================================
         PURCHASE RECEIPT
====================================
Reference: ${pin.reference}
Date: ${date}

SERVICE DETAILS
------------------------------------
Service: ${pin.ServiceProduct?.name || pin.service}
Variation: ${pin.ServiceVariation?.name || pin.variation}
Quantity: ${pin.quantity}
Amount: ₦${pin.amount.toLocaleString()}

CUSTOMER INFO
------------------------------------
Phone: ${pin.phone}
${pin.email ? `Email: ${pin.email}` : ''}
${pin.customerName ? `Name: ${pin.customerName}` : ''}
${pin.profileCode ? `Profile ID: ${pin.profileCode}` : ''}

DELIVERY INFO
------------------------------------
Status: ${pin.status}
${pin.pin ? `PIN: ${pin.pin}` : ''}
${pin.serialNumber ? `Serial: ${pin.serialNumber}` : ''}

Thank you for your purchase!
====================================
    `.trim();
  },

  /**
   * Download receipt as text file
   */
  downloadReceipt(pin: VendedPin, filename?: string): void {
    const receipt = this.generateReceipt(pin);
    const blob = new Blob([receipt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `receipt-${pin.reference}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};