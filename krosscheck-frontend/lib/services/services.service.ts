// src/lib/services/services.service.ts - FINAL VERSION
import apiClient from '@/lib/api/client';
import {
  BackendError,
  PurchaseServiceDto,
  GuestPurchaseDto,
  VerifyProfileDto,
  PurchaseResponse,
  PaymentInitResponse,
  PurchaseSuccessResponse,
  ProfileVerificationResponse,
  ProfileCheckResponse,
  PaymentStatusResponse,
  PaymentCallbackResponse,
  VendedPin,
  ServiceProduct,
  ServiceVariation,
  PublicServiceProduct,
  PublicServiceVariation,
  ServiceIconConfig, // IMPORTED - not declared here anymore
} from '../types/services';
import {
  GraduationCap,
  BookOpen,
  FileText,
  Smartphone,
  Wifi,
  Zap,
  Tv,
  ShoppingCart,
  type LucideIcon,
} from 'lucide-react';

class ServicesService {
  // ========== PUBLIC ENDPOINTS ==========

  async getMarketplaceServices(): Promise<PublicServiceProduct[]> {
    try {
      const { data } = await apiClient.get('/services');
      return this.transformToPublicServices(data);
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch services');
    }
  }

  async getServiceDetails(code: string, variationCode?: string): Promise<any> {
    try {
      const { data } = await apiClient.get(`/services/${code}/details`, {
        params: { variationCode }
      });
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch service details');
    }
  }

  async verifyProfile(dto: VerifyProfileDto): Promise<ProfileVerificationResponse> {
    try {
      const { data } = await apiClient.post('/services/verify-profile', dto);
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to verify profile');
    }
  }

  async checkProfileUsage(profileId: string): Promise<ProfileCheckResponse> {
    try {
      const { data } = await apiClient.get(`/services/check-profile/${profileId}`);
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to check profile usage');
    }
  }

  /**
 * Get receipt data publicly (no auth required)
 * Works for both guests and logged-in users
 */
  async getPublicReceipt(reference: string) {
    try {
     const { data } = await apiClient.get(`/services/receipt/public/${reference}`); 
      return data;
    } catch (error: any) {
      console.error('Failed to fetch public receipt:', error);
      throw error;
    }
  }
  // ========== AUTHENTICATED USER PURCHASE ==========

  async purchaseService(dto: PurchaseServiceDto): Promise<PurchaseResponse> {
    try {
      const payload = {
        ...dto,
        payWithWallet: dto.payWithWallet ?? true,
        quantity: dto.quantity ?? 1,
      };

      const { data } = await apiClient.post('/services/purchase', payload);
      return this.normalizePurchaseResponse(data);
    } catch (error: any) {
      throw this.handleError(error, 'Purchase failed');
    }
  }

  // ========== GUEST PURCHASE ==========

  async guestPurchase(dto: GuestPurchaseDto): Promise<PurchaseResponse> {
    try {
      const payload = {
        ...dto,
        payWithWallet: false,
        quantity: dto.quantity ?? 1,
      };

      const { data } = await apiClient.post('/services/guest/purchase', payload);
      return this.normalizePurchaseResponse(data);
    } catch (error: any) {
      throw this.handleError(error, 'Guest purchase failed');
    }
  }

  // ========== AGENT PURCHASE ==========

  async agentPurchase(dto: PurchaseServiceDto): Promise<PurchaseResponse> {
    try {
      const payload = {
        ...dto,
        payWithWallet: dto.payWithWallet ?? true,
        quantity: dto.quantity ?? 1,
      };

      const { data } = await apiClient.post('/services/agent/purchase', payload);
      return this.normalizePurchaseResponse(data);
    } catch (error: any) {
      throw this.handleError(error, 'Agent purchase failed');
    }
  }

  // ========== USER PURCHASE HISTORY ==========

  async getMyPurchases(): Promise<VendedPin[]> {
    try {
      const { data } = await apiClient.get('/services/my-purchases');
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch purchases');
    }
  }

  async getServiceHistory(service?: string): Promise<VendedPin[]> {
    try {
      const { data } = await apiClient.get('/services/history', {
        params: { service }
      });
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch service history');
    }
  }

  async getPinByReference(reference: string): Promise<VendedPin> {
    try {
      const { data } = await apiClient.get(`/services/pin/${reference}`);
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch PIN');
    }
  }

  // ========== PAYMENT STATUS ==========

  async checkPaymentStatus(reference: string): Promise<PaymentStatusResponse> {
    try {
      const { data } = await apiClient.get(`/services/payment-status/${reference}`);
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to check payment status');
    }
  }

  async paymentCallback(reference: string): Promise<PaymentCallbackResponse> {
    try {
      const { data } = await apiClient.get('/services/payment-callback', {
        params: { reference }
      });
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Payment callback failed');
    }
  }

  // ========== ADMIN ENDPOINTS ==========

  async retryFailedPurchase(reference: string): Promise<{ success: boolean; message: string }> {
    try {
      const { data } = await apiClient.post(`/services/admin/retry-failed-purchase/${reference}`);
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to retry purchase');
    }
  }

  async getFailedPurchases(resolved?: boolean): Promise<any[]> {
    try {
      const { data } = await apiClient.get('/services/admin/failed-purchases', {
        params: { resolved }
      });
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch failed purchases');
    }
  }

  async getPurchaseHealth(): Promise<any> {
    try {
      const { data } = await apiClient.get('/services/admin/purchase-health');
      return data;
    } catch (error: any) {
      throw this.handleError(error, 'Failed to fetch purchase health');
    }
  }

  // ========== UTILITY METHODS ==========

  private handleError(error: any, defaultMessage: string): Error {
    console.error(`${defaultMessage}:`, error);

    if (error.response?.data) {
      const backendError = error.response.data as BackendError;
      if (backendError.message) {
        let errorMessage = backendError.message;
        if (backendError.details) {
          errorMessage += `: ${backendError.details}`;
        }
        return new Error(errorMessage);
      }
    }

    if (error.message) {
      return error;
    }

    return new Error(defaultMessage);
  }

  private normalizePurchaseResponse(data: any): PurchaseResponse {
    if (data.requiresPayment === true) {
      return {
        requiresPayment: true,
        paymentUrl: data.paymentUrl,
        reference: data.reference,
        accessCode: data.accessCode,
        quantity: data.quantity || 1,
        unitPrice: data.unitPrice,
        totalPrice: data.totalPrice,
        message: data.message,
      } as PaymentInitResponse;
    }

    return {
      success: true,
      reference: data.reference,
      service: data.service,
      serviceName: data.serviceName,
      variation: data.variation,
      quantity: data.quantity || 1,
      unitPrice: data.unitPrice,
      totalPrice: data.totalPrice,
      amountPaid: data.amountPaid,
      pins: data.pins || [],
      profileCode: data.profileCode,
      customerName: data.customerName,
      aggregatorReference: data.aggregatorReference,
      vendedPinIds: data.vendedPinIds,
      message: data.message,
    } as PurchaseSuccessResponse;
  }

  // private transformToPublicServices(services: ServiceProduct[]): PublicServiceProduct[] {
  //   return services.map(service => ({
  //     id: service.id,
  //     code: service.code,
  //     name: service.name,
  //     description: service.description,
  //     isActive: service.isActive,
  //     variations: service.variations?.filter(v => v.isActive).map(v => ({
  //       id: v.id,
  //       variationCode: v.variationCode,
  //       name: v.name,
  //       sellingPrice: v.sellingPrice,
  //       isActive: v.isActive,
  //       fixedPrice: v.fixedPrice,
  //     })),
  //   }));
  // }

  // UPDATE FOR services.service.ts
  // In the transformToPublicServices method

  private transformToPublicServices(services: ServiceProduct[]): PublicServiceProduct[] {
    return services.map(service => ({
      id: service.id,
      code: service.code,
      name: service.name,
      description: service.description,
      isActive: service.isActive,
      variations: service.variations?.filter(v => v.isActive).map(v => ({
        id: v.id,
        variationCode: v.variationCode,
        name: v.name,
        sellingPrice: v.sellingPrice,
        isActive: v.isActive,
        fixedPrice: v.fixedPrice,
        // Include aggregatorPrice for JAMB services (required for transparency)
        ...(service.code === 'JAMB' && { aggregatorPrice: v.aggregatorPrice }),
      })),
    }));
  }

  // This change exposes aggregatorPrice ONLY for JAMB services
  // Other services keep their cost structure private

  // ========== ICON AND IMAGE METHODS ==========

  /**
   * Get service icon configuration with image URL and fallback Lucide icon
   * @param code Service code
   * @param imageUrl Optional custom image URL from backend
   * @returns ServiceIconConfig with image, icon component, and color
   */
  getServiceIconConfig(code: string, imageUrl?: string): ServiceIconConfig {
    const iconMap: Record<string, ServiceIconConfig> = {
      'JAMB': {
        image: imageUrl || '/assets/img/services/jamb.png',
        icon: GraduationCap,
        color: 'text-blue-600',
      },
      'WAEC': {
        image: imageUrl || '/assets/img/services/waec.svg',
        icon: BookOpen,
        color: 'text-green-600',
      },
      'WAEC_REGISTRATION': {
        image: imageUrl || '/assets/img/services/waec.svg',
        icon: FileText,
        color: 'text-green-700',
      },
      'NECO': {
        image: imageUrl || '/assets/img/services/neco.png',
        icon: BookOpen,
        color: 'text-purple-600',
      },
      'NABTEB': {
        image: imageUrl || '/assets/img/services/nabteb.png',
        icon: FileText,
        color: 'text-orange-600',
      },
      'AIRTIME': {
        image: imageUrl || '/assets/img/services/airtime.png',
        icon: Smartphone,
        color: 'text-pink-600',
      },
      'DATA': {
        image: imageUrl || '/assets/img/services/data.png',
        icon: Wifi,
        color: 'text-cyan-600',
      },
      'ELECTRICITY': {
        image: imageUrl || '/assets/img/services/electricity.png',
        icon: Zap,
        color: 'text-yellow-600',
      },
      'TV': {
        image: imageUrl || '/assets/img/services/tv.png',
        icon: Tv,
        color: 'text-indigo-600',
      },
    };

    return iconMap[code] || {
      image: imageUrl,
      icon: ShoppingCart,
      color: 'text-gray-600',
    };
  }

  /**
   * Get only the Lucide icon component (for backward compatibility)
   * @param code Service code
   * @returns LucideIcon component
   */
  getServiceIcon(code: string): LucideIcon {
    return this.getServiceIconConfig(code).icon;
  }

  /**
   * Get emoji icon (legacy support)
   * @param code Service code
   * @returns Emoji string
   */
  getServiceEmoji(code: string): string {
    const emojiMap: Record<string, string> = {
      'JAMB': '🎓',
      'WAEC': '📚',
      'WAEC_REGISTRATION': '📖',
      'NECO': '📖',
      'NABTEB': '📝',
      'AIRTIME': '📱',
      'DATA': '📶',
      'ELECTRICITY': '💡',
      'TV': '📺',
    };
    return emojiMap[code] || '🛒';
  }

  // Validation methods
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
  }

  validateProfileId(profileId: string): { isValid: boolean; message?: string } {
    if (!profileId) {
      return { isValid: false, message: 'Profile ID is required for JAMB' };
    }

    const trimmed = profileId.trim();
    if (trimmed.length < 10) {
      return { isValid: false, message: 'Profile ID must be at least 10 characters' };
    }

    if (trimmed.length > 15) {
      return { isValid: false, message: 'Profile ID must not exceed 15 characters' };
    }

    if (!/^[A-Z0-9]+$/i.test(trimmed)) {
      return { isValid: false, message: 'Profile ID can only contain letters and numbers' };
    }

    return { isValid: true };
  }

  calculateTotal(price: number, quantity: number): number {
    return price * quantity;
  }

  getServiceCategory(code: string): string {
    if (['JAMB', 'WAEC', 'NECO', 'NABTEB', 'WAEC_REGISTRATION'].includes(code)) {
      return 'education';
    } else if (['AIRTIME', 'DATA'].includes(code)) {
      return 'telecom';
    } else if (['ELECTRICITY', 'TV'].includes(code)) {
      return 'utilities';
    }
    return 'other';
  }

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
  }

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
  }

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
  }
}

export const servicesService = new ServicesService();
// No need to re-export ServiceIconConfig - it's already exported from types/services.ts