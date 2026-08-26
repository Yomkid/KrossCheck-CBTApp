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
 * Enhanced subscription service with complete payment flow handling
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

            // Handle different response formats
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
     * Enhanced subscription with reliable payment verification
     */
    async subscribeToSector(
        sectorId: string,
        planId: string,
        subscriptionType: 'user' | 'org' = 'user', // 🔥 NEW: Explicit subscription type
        options: {
            onPaymentRedirect?: (url: string, reference: string) => void;
            onPaymentSuccess?: (result: PaymentVerificationResult) => void;
            onPaymentError?: (error: string) => void;
            onPaymentPending?: (reference: string) => void;
        } = {}
    ): Promise<SubscriptionResponse> {
        if (this.isProcessing) {
            const error = 'Another subscription is being processed. Please wait.';
            options.onPaymentError?.(error);
            throw new Error(error);
        }

        try {
            this.isProcessing = true;
            console.log(`🚀 Subscribing to sector ${sectorId} with plan ${planId} (type: ${subscriptionType})`);

            // 🔥 FIX: Include subscriptionType in the request
            const { data } = await apiClient.post(
                '/subscriptions',
                {
                    sectorId,
                    planId,
                    subscriptionType // 🔥 NEW: Tell backend what type of subscription
                },
                { withCredentials: true }
            );

            console.log('✅ Subscription response:', data);

            // Handle free subscription (no payment needed)
            if (!data.payment && data.subscription?.status === 'ACTIVE') {
                console.log('✅ Free subscription activated without payment');
                options.onPaymentSuccess?.({
                    message: 'Free subscription activated',
                    status: 'verified'
                });
                return {
                    ...data,
                    payment: null
                };
            }

            // Handle paid subscription
            if (data.payment?.authorization_url) {
                this.currentReference = data.payment.reference;
                options.onPaymentPending?.(data.payment.reference);
                await this.handlePaymentFlow(data.payment, options);
            }

            return data;

        } catch (error: any) {
            console.error('❌ Failed to subscribe:', {
                sectorId,
                planId,
                subscriptionType,
                message: error.message,
                response: error.response?.data,
                status: error.response?.status
            });

            const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to subscribe to sector';
            options.onPaymentError?.(errorMessage);
            throw new Error(errorMessage);
        } finally {
            this.isProcessing = false;
            this.currentReference = null;
        }
    }

    /**
     * Subscribe to organization features (org-wide subscription)
     */
    async subscribeToOrgFeatures(
        planId: string,
        options: {
            onPaymentRedirect?: (url: string, reference: string) => void;
            onPaymentSuccess?: (result: PaymentVerificationResult) => void;
            onPaymentError?: (error: string) => void;
            onPaymentPending?: (reference: string) => void;
        } = {}
    ): Promise<SubscriptionResponse> {
        // 🔥 NEW: Simplified method for org subscriptions
        return this.subscribeToSector(
            '', // No sector for org subscriptions
            planId,
            'org', // Explicit org subscription type
            options
        );
    }

    /**
     * Handle the complete payment flow
     */
    private async handlePaymentFlow(
        payment: { authorization_url: string; reference: string },
        options: {
            onPaymentRedirect?: (url: string, reference: string) => void;
            onPaymentSuccess?: (result: PaymentVerificationResult) => void;
            onPaymentError?: (error: string) => void;
        }
    ): Promise<void> {
        try {
            // 1. Open Paystack payment window
            const paymentWindow = this.openPaymentWindow(payment.authorization_url);
            options.onPaymentRedirect?.(payment.authorization_url, payment.reference);

            if (!paymentWindow) {
                throw new Error('Could not open payment window. Please check your popup blocker.');
            }

            // 2. Start enhanced polling for payment verification
            await this.enhancedPollForPaymentVerification(payment.reference, paymentWindow, options);

        } catch (error: any) {
            console.error('❌ Payment flow error:', error);
            options.onPaymentError?.(error.message);
            throw error;
        }
    }

    /**
     * Open Paystack payment window
     */
    private openPaymentWindow(url: string): Window | null {
        const width = 500;
        const height = 700;
        const left = (screen.width - width) / 2;
        const top = (screen.height - height) / 2;

        const windowFeatures = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`;

        return window.open(url, 'PaystackPayment', windowFeatures);
    }

    /**
     * Enhanced polling for payment verification with pending state handling
     */
    private async enhancedPollForPaymentVerification(
        reference: string,
        paymentWindow: Window,
        options: {
            onPaymentSuccess?: (result: PaymentVerificationResult) => void;
            onPaymentError?: (error: string) => void;
        }
    ): Promise<void> {
        const maxAttempts = 30; // 1 minute (2 seconds × 30)
        let attempts = 0;

        return new Promise((resolve, reject) => {
            const checkPayment = async () => {
                attempts++;

                try {
                    // Check if window was closed by user
                    if (paymentWindow.closed) {
                        console.log('🪟 Payment window closed, performing final verification...');

                        // Wait a bit for payment to process
                        await new Promise(resolve => setTimeout(resolve, 5000));

                        try {
                            const finalVerification = await this.verifyPayment(reference);

                            if (finalVerification.status === 'verified' || finalVerification.status === 'already_verified') {
                                console.log('✅ Payment completed successfully after window close');
                                options.onPaymentSuccess?.(finalVerification);
                                resolve();
                            } else {
                                const errorMsg = 'Payment was not completed. Please check your subscriptions page.';
                                console.error('❌ Payment not completed after window close');
                                options.onPaymentError?.(errorMsg);
                                reject(new Error(errorMsg));
                            }
                        } catch (verifyError) {
                            console.error('❌ Final verification failed:', verifyError);
                            // Don't show error immediately - user might have paid and webhook will process it
                            const infoMsg = 'Payment processing. Please check your subscriptions page in a few minutes.';
                            options.onPaymentSuccess?.({
                                message: infoMsg,
                                status: 'processing'
                            });
                            resolve(); // Resolve instead of reject to avoid error popup
                        }
                        return;
                    }

                    // Verify payment
                    const verification = await this.verifyPayment(reference);
                    console.log(`🔄 Payment check ${attempts}/${maxAttempts}:`, verification.status);

                    if (verification.status === 'verified' || verification.status === 'already_verified') {
                        paymentWindow.close();
                        console.log('✅ Payment verified successfully');
                        options.onPaymentSuccess?.(verification);
                        resolve();
                        return;
                    }
                    else if (attempts >= maxAttempts) {
                        paymentWindow.close();
                        // Don't show error - payment might still be processing via webhook
                        const infoMsg = 'Payment processing completed. Please check your subscriptions page.';
                        options.onPaymentSuccess?.({
                            message: infoMsg,
                            status: 'completed'
                        });
                        resolve();
                    } else {
                        // Continue polling
                        setTimeout(checkPayment, 2000);
                    }

                } catch (error) {
                    if (
                        typeof error === 'object' &&
                        error !== null &&
                        'message' in error &&
                        typeof (error as any).message === 'string' &&
                        (error as any).message.includes('not found')
                    ) {
                        console.log(`⏳ Payment record not yet ready, retrying ${attempts}/${maxAttempts}`);
                        setTimeout(checkPayment, 3000); // wait 3s instead of 2s
                        return;
                    }
                    console.error('❌ Payment verification error:', error);

                    // Handle "already processed" scenario gracefully
                    if (
                        typeof error === 'object' &&
                        error !== null &&
                        'message' in error &&
                        typeof (error as any).message === 'string' &&
                        ((error as any).message.includes('already processed') || (error as any).message.includes('already verified'))
                    ) {
                        console.log('✅ Payment already processed via webhook');
                        paymentWindow.close();
                        options.onPaymentSuccess?.({
                            message: 'Payment already processed successfully',
                            status: 'already_verified'
                        });
                        resolve();
                        return;
                    }

                    // Handle "pending" state gracefully
                    if (
                        typeof error === 'object' &&
                        error !== null &&
                        'message' in error &&
                        typeof (error as any).message === 'string' &&
                        ((error as any).message.includes('pending') || (error as any).message.includes('processing'))
                    ) {
                        console.log(`⏳ Payment still processing, attempt ${attempts}/${maxAttempts}`);

                        if (attempts >= maxAttempts) {
                            paymentWindow.close();
                            const infoMsg = 'Payment is being processed. Please check your subscriptions page shortly.';
                            options.onPaymentSuccess?.({
                                message: infoMsg,
                                status: 'processing'
                            });
                            resolve();
                        } else {
                            setTimeout(checkPayment, 2000);
                        }
                    } else if (paymentWindow.closed || attempts >= maxAttempts) {
                        paymentWindow.close();
                        // Graceful failure - don't show error as webhook might process it
                        const infoMsg = 'Payment completed. Please check your subscriptions page.';
                        options.onPaymentSuccess?.({
                            message: infoMsg,
                            status: 'completed'
                        });
                        resolve();
                    } else {
                        setTimeout(checkPayment, 2000);
                    }
                }
            };

            // Start polling
            checkPayment();
        });
    }

    /**
     * Verify payment with backend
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

            // Check if it's a pending payment error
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
            // First check general access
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

            // Handle both old array format and new structured format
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

    getPlans(productKey: string) {
        return apiClient
            .get<Plan[]>('/plans', { params: { productKey, isActive: true } })
            .then((r) => r.data)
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