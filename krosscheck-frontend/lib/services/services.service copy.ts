// src/lib/services/services.service.ts
import apiClient from '@/lib/api/client';

// ==================== INTERFACES ====================

// ADMIN/INTERNAL INTERFACES (Full data)
export interface ServiceProduct {
    id: string;
    code: string;
    name: string;
    description?: string;
    activeAggregator: string; // Internal - admin only
    isActive: boolean;
    variations?: ServiceVariation[];
}

export interface ServiceVariation {
    id: string;
    variationCode: string;
    name: string;
    aggregatorPrice: number; // Internal - admin only
    sellingPrice: number;
    fixedPrice: boolean;
    isActive: boolean;
    commissionType?: string; // Internal - admin only
    commissionValue?: number; // Internal - admin only
    agentCommissionRate?: number; // Internal - admin only
}

// USER-FACING INTERFACES (Public data)
export interface PublicServiceProduct {
    id: string;
    code: string;
    name: string;
    description?: string;
    isActive: boolean;
    variations?: PublicServiceVariation[];
    icon?: string;
    category?: string;
    metadata?: {
        deliveryTime: string;
        supportHours: string;
        reliability: string;
    };
}

export interface PublicServiceVariation {
    id: string;
    variationCode: string;
    name: string;
    sellingPrice: number; // Only selling price, no aggregator price
    isActive: boolean;
    fixedPrice: boolean;
}

export interface PublicServiceDetails {
    product: PublicServiceProduct;
    variations: PublicServiceVariation[];
    defaultVariation?: PublicServiceVariation;
}



export interface ServiceDetails {
    product: ServiceProduct;
    variations: ServiceVariation[];
    defaultVariation?: ServiceVariation;
}

export interface PurchaseRequest {
    service: string;          // Service code e.g., 'JAMB'
    variationCode: string;    // Variation code e.g., 'utme'
    phone: string;           // Customer phone number
    email?: string;          // Customer email (optional)
    profileId?: string;      // For JAMB: profile ID
    payWithWallet?: boolean; // Use wallet balance (default: true)
    quantity?: number;       // Number of units (default: 1)
    agentId?: string;        // Agent ID if applicable
    customerName?: string;   // Customer name
}

export interface GuestPurchaseRequest extends Omit<PurchaseRequest, 'agentId'> {
    // Guest purchases don't have agentId
}

export interface VerifyProfileRequest {
    service: string;        // 'JAMB'
    profileId: string;      // Profile code to verify
    variationCode?: string; // Optional variation code
}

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

export interface PaymentCallbackResponse {
    success: boolean;
    status: 'completed' | 'pending';
    reference: string;
    service?: string;
    variation?: string;
    message: string;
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

export interface PurchaseHealth {
    totalFailed: number;
    unresolved: number;
    retryable: number;
    todayFailed: number;
    requiresAttention: boolean;
}

// ==================== SERVICE ====================
export const servicesService = {
    // ========== PUBLIC ENDPOINTS ==========

    /**
     * Get all available services
     */
    // async getAvailableServices(): Promise<ServiceProduct[]> {
    //     const { data } = await apiClient.get('/services');
    //     return data;
    // },

    // ========== USER-FACING METHODS (NO AGGREGATOR INFO) ==========

    /**
     * Get services for public marketplace (hides internal info)
     */
    // ========== PUBLIC ENDPOINTS (USER-FACING) ==========

    /**
     * Get services for public marketplace (hides internal info)
     */
    // async getMarketplaceServices(): Promise<PublicServiceProduct[]> {
    //     const { data } = await apiClient.get('/services');

    //     // Transform data to hide internal information from users
    //     return data.map((service: any) => ({
    //         id: service.id,
    //         code: service.code,
    //         name: service.name,
    //         description: service.description,
    //         isActive: service.isActive,
    //         variations: service.variations?.filter((v: any) => v.isActive).map((v: any) => ({
    //             id: v.id,
    //             variationCode: v.variationCode,
    //             name: v.name,
    //             sellingPrice: v.sellingPrice,
    //             isActive: v.isActive,
    //             fixedPrice: v.fixedPrice,
    //         })) || [],
    //         icon: this.getServiceIcon(service.code),
    //         category: this.getServiceCategory(service.code),
    //         metadata: {
    //             deliveryTime: 'Instant',
    //             supportHours: '24/7',
    //             reliability: '99.9%',
    //         }
    //     }));
    // },


    // In services.service.ts, update getMarketplaceServices():
    async getMarketplaceServices(): Promise<PublicServiceProduct[]> {
        console.log('🔄 Fetching marketplace services...');

        try {
            const response = await apiClient.get('/services');
            console.log('✅ API Response:', response.data);

            // Check what data we're getting
            const firstService = response.data[0];
            console.log('📊 First service structure:', {
                id: firstService?.id,
                code: firstService?.code,
                name: firstService?.name,
                hasVariations: !!firstService?.variations,
                variationCount: firstService?.variations?.length,
                variations: firstService?.variations,
            });

            // Transform data to hide internal information from users
            const transformed = response.data.map((service: any) => {
                const variations = service.variations || [];

                return {
                    id: service.id,
                    code: service.code,
                    name: service.name,
                    description: service.description,
                    isActive: service.isActive,
                    variations: variations
                        .filter((v: any) => v.isActive)
                        .map((v: any) => ({
                            id: v.id,
                            variationCode: v.variationCode,
                            name: v.name,
                            sellingPrice: v.sellingPrice,
                            isActive: v.isActive,
                            fixedPrice: v.fixedPrice,
                        })),
                    icon: this.getServiceIcon(service.code),
                    category: this.getServiceCategory(service.code),
                    metadata: {
                        deliveryTime: 'Instant',
                        supportHours: '24/7',
                        reliability: '99.9%',
                    }
                };
            });

            console.log('🎯 Transformed services:', transformed);
            return transformed;

        } catch (error) {
            console.error('❌ Error fetching marketplace services:', error);
            throw error;
        }
    },
    /**
     * Get service details for users (hides internal info)
     */
    // Replace the method in services.service.ts
    async getServiceDetailsForUsers(
        code: string,
        variationCode?: string
    ): Promise<PublicServiceDetails> {
        try {
            // Direct API call to handle any format
            const { data } = await apiClient.get(`/services/${code}/details`, {
                params: { variationCode }
            });

            console.log('📡 Service details response:', data);

            // Check response format
            let productData, variationsData;

            if (data.product) {
                // Format 1: { product: {...}, variations: [...] }
                productData = data.product;
                variationsData = data.variations;
            } else {
                // Format 2: { id: "...", code: "...", variations: [...] }
                productData = data;
                variationsData = data.variations;
            }

            // Transform to public format
            return {
                product: {
                    id: productData.id,
                    code: productData.code,
                    name: productData.name,
                    description: productData.description,
                    isActive: productData.isActive,
                },
                variations: variationsData.map(v => ({
                    id: v.id,
                    variationCode: v.variationCode,
                    name: v.name,
                    sellingPrice: v.sellingPrice,
                    isActive: v.isActive,
                    fixedPrice: v.fixedPrice,
                })),
                defaultVariation: variationsData?.[0] ? {
                    id: variationsData[0].id,
                    variationCode: variationsData[0].variationCode,
                    name: variationsData[0].name,
                    sellingPrice: variationsData[0].sellingPrice,
                    isActive: variationsData[0].isActive,
                    fixedPrice: variationsData[0].fixedPrice,
                } : undefined,
            };

        } catch (error) {
            console.error('Failed to fetch service details:', error);
            throw error;
        }
    },


    /**
     * Get service details with variations
     */
    async getServiceDetails(
        code: string,
        variationCode?: string
    ): Promise<ServiceDetails> {
        const { data } = await apiClient.get(`/services/${code}/details`, {
            params: { variationCode }
        });
        return data;
    },

    /**
     * Verify profile (for JAMB services)
     */
    // In services.service.ts, update the verifyProfile method signature:
    async verifyProfile(request: VerifyProfileRequest): Promise<{
        valid: boolean;
        message: string;
        profileId?: string;
        customerName?: string;
        data?: any;
    }> {
        const { data } = await apiClient.post('/services/verify-profile', request);
        return data;
    },

    /**
     * Check if profile has been used before
     */
    async checkProfileUsage(profileId: string): Promise<ProfileCheckResponse> {
        const { data } = await apiClient.get(`/services/check-profile/${profileId}`);
        return data;
    },

    // ========== AUTHENTICATED USER ENDPOINTS ==========

    /**
     * Purchase service (authenticated user)
     */
    async purchaseService(request: PurchaseRequest): Promise<{
        success: boolean;
        message: string;
        reference?: string;
        requiresPayment?: boolean;
        paymentUrl?: string;
        vendedPin?: VendedPin;
    }> {
        const { data } = await apiClient.post('/services/purchase', {
            ...request,
            payWithWallet: request.payWithWallet ?? true,
            quantity: request.quantity ?? 1,
        });
        return data;
    },

    /**
     * Get user's purchase history
     */
    async getMyPurchases(): Promise<VendedPin[]> {
        const { data } = await apiClient.get('/services/my-purchases');
        return data;
    },

    /**
     * Get service-specific history
     */
    async getServiceHistory(service?: string): Promise<VendedPin[]> {
        const { data } = await apiClient.get('/services/history', {
            params: { service }
        });
        return data;
    },

    /**
     * Get PIN details by reference
     */
    async getPinByReference(reference: string): Promise<VendedPin> {
        const { data } = await apiClient.get(`/services/pin/${reference}`);
        return data;
    },

    /**
     * Check payment status
     */
    async checkPaymentStatus(reference: string): Promise<PaymentStatusResponse> {
        const { data } = await apiClient.get(`/services/payment-status/${reference}`);
        return data;
    },

    // ========== GUEST ENDPOINTS ==========

    /**
     * Purchase service as guest
     */
    async guestPurchase(request: GuestPurchaseRequest): Promise<{
        success: boolean;
        message: string;
        reference?: string;
        requiresPayment?: boolean;
        paymentUrl?: string;
        vendedPin?: VendedPin;
    }> {
        const { data } = await apiClient.post('/services/guest/purchase', {
            ...request,
            payWithWallet: false, // Guests always pay directly
            quantity: request.quantity ?? 1,
        });
        return data;
    },

    // ========== AGENT ENDPOINTS ==========

    /**
     * Purchase service as agent (for customer)
     */
    async agentPurchase(request: PurchaseRequest): Promise<{
        success: boolean;
        message: string;
        reference?: string;
        requiresPayment?: boolean;
        paymentUrl?: string;
        vendedPin?: VendedPin;
    }> {
        const { data } = await apiClient.post('/services/agent/purchase', request);
        return data;
    },

    // ========== PAYMENT & CALLBACK ==========

    /**
     * Handle payment callback from Paystack
     */
    async paymentCallback(reference: string): Promise<PaymentCallbackResponse> {
        const { data } = await apiClient.get('/services/payment-callback', {
            params: { reference }
        });
        return data;
    },



    // ========== ADMIN ENDPOINTS (FULL DATA) ==========

    /**
     * Get all services with full info (admin only)
     */
    async getAllServicesWithFullInfo(): Promise<ServiceProduct[]> {
        const { data } = await apiClient.get('/services');
        return data; // Returns full data including aggregator info
    },

    // ========== COMPATIBILITY METHODS (Keep existing) ==========

    /**
     * Get all available services (legacy - returns full data)
     * @deprecated Use getMarketplaceServices() for users, getAllServicesWithFullInfo() for admin
     */
    async getAvailableServices(): Promise<ServiceProduct[]> {
        const { data } = await apiClient.get('/services');
        return data;
    },



    // ========== UTILITY METHODS ==========

    /**
     * Check if current user is admin (for conditional rendering)
     */
    isAdminView(): boolean {
        // This would check user role/context in a real app
        // For now, you can implement based on your auth system
        return false; // Default to user view
    },

    /**
     * Get appropriate service data based on user role
     */
    async getServicesForCurrentUser(): Promise<PublicServiceProduct[] | ServiceProduct[]> {
        if (this.isAdminView()) {
            return this.getAllServicesWithFullInfo();
        } else {
            return this.getMarketplaceServices();
        }
    },

    /**
     * Retry failed purchase (admin only)
     */
    async retryFailedPurchase(reference: string): Promise<{
        success: boolean;
        message: string;
    }> {
        const { data } = await apiClient.post(`/services/admin/retry-failed-purchase/${reference}`);
        return data;
    },

    /**
     * Get failed purchases (admin only)
     */
    async getFailedPurchases(resolved?: boolean): Promise<any[]> {
        const { data } = await apiClient.get('/services/admin/failed-purchases', {
            params: { resolved }
        });
        return data;
    },




    /**
     * Get purchase health metrics (admin only)
     */
    async getPurchaseHealth(): Promise<PurchaseHealth> {
        const { data } = await apiClient.get('/services/admin/purchase-health');
        return data;
    },

    // ========== UTILITY METHODS ==========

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
     * Get service icon based on code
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
        // Remove all non-digits
        const digits = phone.replace(/\D/g, '');

        if (!digits) {
            return { isValid: false, message: 'Phone number is required' };
        }

        if (digits.length !== 11) {
            return { isValid: false, message: 'Phone number must be 11 digits' };
        }

        if (!digits.startsWith('0')) {
            return { isValid: false, message: 'Phone number must start with 0' };
        }

        return { isValid: true };
    },

    /**
     * Validate profile ID for JAMB
     */
    validateProfileId(profileId: string): { isValid: boolean; message?: string } {
        if (!profileId || profileId.trim().length < 3) {
            return { isValid: false, message: 'Profile ID is required' };
        }

        // JAMB profile IDs are usually alphanumeric, 10-15 characters
        const trimmed = profileId.trim();
        if (trimmed.length < 10 || trimmed.length > 15) {
            return {
                isValid: false,
                message: 'Profile ID should be 10-15 characters'
            };
        }

        if (!/^[A-Z0-9]+$/i.test(trimmed)) {
            return {
                isValid: false,
                message: 'Profile ID can only contain letters and numbers'
            };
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
     * Mask sensitive information
     */
    maskInfo(info: string, visibleChars: number = 4): string {
        if (!info || info.length <= visibleChars) return info;

        const masked = '*'.repeat(info.length - visibleChars);
        const visible = info.slice(-visibleChars);
        return masked + visible;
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