import apiClient from '@/lib/api/client';

export interface PlanEntitlement {
    key: string
    valueType: 'NUMBER' | 'BOOLEAN' | 'STRING' | 'JSON'
    numberValue: number | null
    booleanValue: boolean | null
    stringValue: string | null
    jsonValue: any
}

export interface Plan {
    id: string;
    name: string;
    code: string;
    price: number | string;
    billingCycle: string;
    description?: string;
    features?: any;
    isActive?: boolean;
    entitlements: PlanEntitlement[]
    createdAt: string;
    updatedAt: string;
}

export function getEntitlementValue<T = any>(plan: Plan, key: string, fallback: T): T {
    const ent = plan.entitlements?.find((e) => e.key === key)
    if (!ent) return fallback
    switch (ent.valueType) {
        case 'NUMBER': return (ent.numberValue ?? fallback) as T
        case 'BOOLEAN': return (ent.booleanValue ?? fallback) as T
        case 'STRING': return (ent.stringValue ?? fallback) as T
        case 'JSON': return (ent.jsonValue ?? fallback) as T
        default: return fallback
    }
}

export interface SubscriptionResponse {
    message: string;
    subscription: any;
    invoice: any;
    payment: {
        authorization_url: string;
        access_code: string;
        reference: string;
    } | null;
}

export interface PaymentVerificationResult {
    message: string;
    status: 'verified' | 'already_verified' | 'failed' | 'processing' | 'completed';
    paymentId?: string;
}

export interface AccessCheckResult {
    hasAccess: boolean;
    reason: string;
    requiresSubscription: boolean;
}

export interface UserSubscriptionsResponse {
    userSubscriptions: any[];
    orgSubscriptions: any[];
    allSubscriptions: any[];
}

/**
 * Subscription service — redirect-based payment flow (no popups)
 */
export class SubscriptionService {
    private isProcessing = false;
    private currentReference: string | null = null;

    /**
     * Get all available plans
     */
    async getPlans(): Promise<Plan[]> {
        try {
            console.log('🔍 Fetching plans from API...');
            const { data } = await apiClient.get('/plans', { withCredentials: true });
            console.log('📊 Plans API response:', data);

            const plans = Array.isArray(data) ? data : [];
            console.log(`✅ Found ${plans.length} plans:`, plans.map(p => ({
                id: p.id,
                name: p.name,
                price: p.price,
                code: p.code,
                isActive: p.isActive
            })));

            return plans;
        } catch (error: any) {
            console.error('❌ Error fetching plans:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });
            return [];
        }
    }

    /**
     * Get plans filtered by product key (renamed from the old overloaded getPlans(productKey))
     */
    getPlansByProduct(productKey: string) {
        return apiClient
            .get<Plan[]>('/plans', { params: { productKey, isActive: true } })
            .then((r) => r.data)
    }

    /**
     * Get the free plan
     */
    async getFreePlan(): Promise<Plan | null> {
        try {
            console.log('🔍 Looking for free plan...');
            const plans = await this.getPlans();

            const freePlan = plans.find(plan => {
                const price = Number(plan.price);
                const isFree = price === 0;
                const isActive = plan.isActive !== false;
                const isFreeCode = plan.code?.toLowerCase().includes('free');
                const isFreeName = plan.name?.toLowerCase().includes('free');

                console.log(`   Plan "${plan.name}":`, {
                    price: plan.price,
                    numericPrice: price,
                    isFree,
                    isActive,
                    code: plan.code,
                    matches: isFree || isFreeCode || isFreeName
                });

                return (isFree || isFreeCode || isFreeName) && isActive;
            });

            if (freePlan) {
                console.log('✅ Found free plan:', {
                    id: freePlan.id,
                    name: freePlan.name,
                    price: freePlan.price,
                    code: freePlan.code
                });
            } else {
                console.log('❌ No free plan found among:', plans.map(p => ({
                    name: p.name,
                    price: p.price,
                    code: p.code,
                    isActive: p.isActive
                })));
            }

            return freePlan || null;
        } catch (error: any) {
            console.error('❌ Error finding free plan:', error.message);
            return null;
        }
    }

    /**
     * Get the premium plan
     */
    async getPremiumPlan(): Promise<Plan | null> {
        try {
            console.log('🔍 Looking for premium plan...');
            const plans = await this.getPlans();

            const premiumPlan = plans.find(plan => {
                const price = Number(plan.price);
                const isPaid = price > 0;
                const isActive = plan.isActive !== false;
                const isPremiumCode = plan.code?.toLowerCase().includes('premium');
                const isPremiumName = plan.name?.toLowerCase().includes('premium');

                console.log(`   Plan "${plan.name}":`, {
                    price: plan.price,
                    numericPrice: price,
                    isPaid,
                    isActive,
                    code: plan.code,
                    matches: isPaid || isPremiumCode || isPremiumName
                });

                return (isPaid || isPremiumCode || isPremiumName) && isActive;
            });

            if (premiumPlan) {
                console.log('✅ Found premium plan:', {
                    id: premiumPlan.id,
                    name: premiumPlan.name,
                    price: premiumPlan.price,
                    code: premiumPlan.code
                });
            } else {
                console.log('❌ No premium plan found among:', plans.map(p => ({
                    name: p.name,
                    price: p.price,
                    code: p.code,
                    isActive: p.isActive
                })));
            }

            return premiumPlan || null;
        } catch (error: any) {
            console.error('❌ Error finding premium plan:', error.message);
            return null;
        }
    }

    /**
     * Get any active plan as fallback
     */
    async getAnyActivePlan(): Promise<Plan | null> {
        try {
            const plans = await this.getPlans();
            const activePlan = plans.find(plan => plan.isActive !== false);
            console.log('🔄 Fallback active plan:', activePlan);
            return activePlan || null;
        } catch (error: any) {
            console.error('❌ Error finding any active plan:', error.message);
            return null;
        }
    }

    /**
     * Check if user has access to a sector
     */
    async checkAccess(sectorId: string): Promise<AccessCheckResult> {
        try {
            console.log(`🔍 Checking subscription access for sector: ${sectorId}`);
            const { data } = await apiClient.get('/subscriptions/check-access', {
                params: { sectorId },
                withCredentials: true,
            });

            console.log(`📊 Access check response:`, data);

            if (typeof data === 'boolean') {
                return {
                    hasAccess: data,
                    reason: data ? 'Access granted' : 'Access denied',
                    requiresSubscription: !data
                };
            }

            return {
                hasAccess: data.hasAccess || data.access || false,
                reason: data.reason || data.message || 'Unknown access status',
                requiresSubscription: data.requiresSubscription || false
            };

        } catch (error: any) {
            console.error('❌ Error checking subscription access:', {
                sectorId,
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });

            return {
                hasAccess: false,
                reason: error.response?.data?.message || 'Error checking access',
                requiresSubscription: true
            };
        }
    }

    /**
     * Subscribe to a sector. For paid plans this performs a full-page redirect
     * to the Paystack authorization_url — no popup, so no popup-blocker issue
     * on mobile/in-app browsers. Payment verification happens on the callback
     * page after Paystack redirects the user back.
     */
    async subscribeToSector(
        sectorId: string,
        planId: string,
        subscriptionType: 'user' | 'org' = 'user',
        options: {
            onPaymentError?: (error: string) => void;
            onFreeActivation?: () => void;
        } = {}
    ): Promise<void> {
        try {
            const { data } = await apiClient.post(
                '/subscriptions',
                { sectorId, planId, subscriptionType },
                { withCredentials: true }
            );

            // Free plan — no payment needed
            if (!data.payment && data.subscription?.status === 'ACTIVE') {
                options.onFreeActivation?.();
                return;
            }

            if (data.payment?.authorization_url) {
                // Persist where to come back to — survives the full navigation away
                sessionStorage.setItem('pendingPayment', JSON.stringify({
                    reference: data.payment.reference,
                    returnPath: window.location.pathname,
                    sectorId,
                }));

                // Full-page redirect — no popup blocker can touch this
                window.location.assign(data.payment.authorization_url);
            }
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Failed to subscribe to sector';
            options.onPaymentError?.(msg);
            throw new Error(msg);
        }
    }

    /**
     * Subscribe to organization features (org-wide subscription)
     */
    async subscribeToOrgFeatures(
        planId: string,
        options: {
            onPaymentError?: (error: string) => void;
            onFreeActivation?: () => void;
        } = {}
    ): Promise<void> {
        return this.subscribeToSector(
            '', // No sector for org subscriptions
            planId,
            'org', // Explicit org subscription type
            options
        );
    }

    /**
     * Verify payment with backend — called from the payment callback page
     */
    async verifyPayment(reference: string): Promise<PaymentVerificationResult> {
        try {
            console.log(`🔍 Verifying payment with reference: ${reference}`);

            const { data } = await apiClient.post(
                '/payments/verify',
                { reference },
                { withCredentials: true }
            );

            console.log('✅ Payment verification result:', data);
            return data;
        } catch (error: any) {
            console.error('❌ Failed to verify payment:', {
                reference,
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });

            const errorMessage = error.response?.data?.message || 'Failed to verify payment';

            if (errorMessage.includes('pending') || errorMessage.includes('processing')) {
                return { message: 'Payment is still processing', status: 'processing' };
            }

            throw new Error(errorMessage);
        }
    }

    /**
     * Manual verification and activation
     */
    async verifyAndActivatePayment(reference: string): Promise<PaymentVerificationResult> {
        try {
            console.log(`🔍 Manual verification for reference: ${reference}`);

            const { data } = await apiClient.post(
                '/payments/verify-and-activate',
                { reference },
                { withCredentials: true }
            );

            console.log('✅ Manual verification result:', data);
            return data;
        } catch (error: any) {
            console.error('❌ Manual verification failed:', error);
            throw new Error(error.response?.data?.message || 'Manual verification failed');
        }
    }

    /**
     * Check subscription status with payment reference verification
     */
    async checkSubscriptionStatus(sectorId: string, reference?: string): Promise<{
        hasAccess: boolean;
        status: 'active' | 'pending' | 'failed' | 'none';
        paymentStatus?: string;
    }> {
        try {
            const accessCheck = await this.checkAccess(sectorId);

            if (accessCheck.hasAccess) {
                return {
                    hasAccess: true,
                    status: 'active'
                };
            }

            return {
                hasAccess: false,
                status: 'pending'
            };

        } catch (error) {
            console.error('Error checking subscription status:', error);
            return {
                hasAccess: false,
                status: 'failed'
            };
        }
    }

    /**
     * Unsubscribe from a sector
     */
    async unsubscribeFromSector(subscriptionId: string): Promise<void> {
        try {
            console.log(`🚀 Unsubscribing from subscription: ${subscriptionId}`);

            await apiClient.post(
                `/subscriptions/${subscriptionId}/cancel`,
                {},
                { withCredentials: true }
            );

            console.log('✅ Unsubscribed successfully');
        } catch (error: any) {
            console.error('❌ Failed to unsubscribe:', {
                subscriptionId,
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });

            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to unsubscribe from sector';
            throw new Error(errorMessage);
        }
    }

    /**
     * Get user's active subscriptions (structured response)
     */
    async getUserSubscriptions(): Promise<UserSubscriptionsResponse> {
        try {
            console.log('🔍 Fetching user subscriptions...');

            const { data } = await apiClient.get('/subscriptions/user/active', {
                withCredentials: true
            });

            console.log(`✅ Found subscriptions:`, {
                userSubscriptions: data?.userSubscriptions?.length || 0,
                orgSubscriptions: data?.orgSubscriptions?.length || 0
            });

            if (Array.isArray(data)) {
                return {
                    userSubscriptions: data,
                    orgSubscriptions: [],
                    allSubscriptions: data
                };
            }

            return {
                userSubscriptions: data?.userSubscriptions || [],
                orgSubscriptions: data?.orgSubscriptions || [],
                allSubscriptions: data?.allSubscriptions || []
            };
        } catch (error: any) {
            console.error('❌ Error fetching subscriptions:', {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });
            return {
                userSubscriptions: [],
                orgSubscriptions: [],
                allSubscriptions: []
            };
        }
    }

    /**
     * Get only user's personal subscriptions
     */
    async getUserPersonalSubscriptions(): Promise<any[]> {
        try {
            console.log('🔍 Fetching personal subscriptions...');

            const { data } = await apiClient.get('/subscriptions/user/personal', {
                withCredentials: true
            });

            console.log(`✅ Found ${Array.isArray(data) ? data.length : 0} personal subscriptions`);
            return Array.isArray(data) ? data : [];
        } catch (error: any) {
            console.error('❌ Error fetching personal subscriptions:', error.message);
            return [];
        }
    }

    /**
     * Get organization subscriptions
     */
    async getOrgSubscriptions(): Promise<any[]> {
        try {
            console.log('🔍 Fetching organization subscriptions...');

            const { data } = await apiClient.get('/subscriptions/org/subscriptions', {
                withCredentials: true
            });

            console.log(`✅ Found ${Array.isArray(data) ? data.length : 0} org subscriptions`);
            return Array.isArray(data) ? data : [];
        } catch (error: any) {
            console.error('❌ Error fetching org subscriptions:', error.message);
            return [];
        }
    }

    /**
     * Get subscription by ID
     */
    async getSubscription(subscriptionId: string): Promise<any> {
        try {
            console.log(`🔍 Fetching subscription: ${subscriptionId}`);

            const { data } = await apiClient.get(`/subscriptions/${subscriptionId}`, {
                withCredentials: true
            });

            console.log('✅ Subscription details:', data);
            return data;
        } catch (error: any) {
            console.error('❌ Error fetching subscription:', {
                subscriptionId,
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });

            throw new Error(error.response?.data?.message || 'Failed to fetch subscription');
        }
    }

    /**
     * Get recommended plan for a sector
     */
    async getRecommendedPlan(sectorId: string): Promise<Plan | null> {
        try {
            console.log(`🔍 Getting recommended plan for sector: ${sectorId}`);

            const { data } = await apiClient.get(`/subscriptions/recommendation/${sectorId}`, {
                withCredentials: true
            });

            console.log('✅ Recommended plan:', data);
            return data;
        } catch (error: any) {
            console.error('❌ Error getting recommended plan:', {
                sectorId,
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });
            return null;
        }
    }

    /**
     * Cancel current payment flow
     */
    cancelPaymentFlow(): void {
        this.isProcessing = false;
        this.currentReference = null;
        console.log('🛑 Payment flow cancelled');
    }

    /**
     * Get current payment status
     */
    getCurrentPaymentStatus(): { isProcessing: boolean; reference: string | null } {
        return {
            isProcessing: this.isProcessing,
            reference: this.currentReference
        };
    }

    /**
     * Check if payment is being processed
     */
    isPaymentProcessing(): boolean {
        return this.isProcessing;
    }

    /**
     * Get current payment reference
     */
    getCurrentPaymentReference(): string | null {
        return this.currentReference;
    }

    subscribe(planId: string, resourceType?: string, resourceId?: string) {
        return apiClient
            .post<SubscriptionResponse>('/subscriptions/subscribe', { planId, resourceType, resourceId })
            .then((r) => r.data)
    }

    getMine() {
        return apiClient.get('/subscriptions/mine').then((r) => r.data)
    }
}

// Create singleton instance
export const subscriptionService = new SubscriptionService();

// Legacy function exports for backward compatibility
export const getPlans = () => subscriptionService.getPlans();
export const getFreePlan = () => subscriptionService.getFreePlan();
export const getPremiumPlan = () => subscriptionService.getPremiumPlan();
export const getAnyActivePlan = () => subscriptionService.getAnyActivePlan();
export const checkSubscription = (sectorId: string) => subscriptionService.checkAccess(sectorId);
export const unsubscribeFromSector = (subscriptionId: string) => subscriptionService.unsubscribeFromSector(subscriptionId);
export const getUserSubscriptions = () => subscriptionService.getUserSubscriptions();
export const getSubscription = (subscriptionId: string) => subscriptionService.getSubscription(subscriptionId);
export const verifyPayment = (reference: string) => subscriptionService.verifyPayment(reference);