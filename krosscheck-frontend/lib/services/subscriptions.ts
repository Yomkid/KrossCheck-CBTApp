import apiClient from '@/lib/api/client';

export interface Plan {
    id: string;
    name: string;
    code: string;
    price: number | string; // Handle both number and string prices
    billingCycle: string;
    description?: string;
    features?: any;
    isActive?: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface SubscriptionResponse {
    message: string;
    subscription: any;
    invoice: any;
    payment: {
        authorization_url: string;
        access_code: string;
        reference: string;
    } | null; // Allow null for free subscriptions
}

/**
 * Get all available plans with enhanced debugging
 */
export const getPlans = async (): Promise<Plan[]> => {
    try {
        console.log('🔍 Fetching plans from API...');
        const { data } = await apiClient.get('/plans', { withCredentials: true });
        console.log('📊 Plans API response:', data);

        // Ensure we return an array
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
};

/**
 * Get the free plan with robust checking
 */
export const getFreePlan = async (): Promise<Plan | null> => {
    try {
        console.log('🔍 Looking for free plan...');
        const plans = await getPlans();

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
};

/**
 * Get the premium plan with robust checking
 */
export const getPremiumPlan = async (): Promise<Plan | null> => {
    try {
        console.log('🔍 Looking for premium plan...');
        const plans = await getPlans();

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
};

/**
 * Get any active plan as fallback
 */
export const getAnyActivePlan = async (): Promise<Plan | null> => {
    try {
        const plans = await getPlans();
        const activePlan = plans.find(plan => plan.isActive !== false);
        console.log('🔄 Fallback active plan:', activePlan);
        return activePlan || null;
    } catch (error: any) {
        console.error('❌ Error finding any active plan:', error.message);
        return null;
    }
};

/**
 * Check if user has access to a sector
 */
export const checkSubscription = async (sectorId: string): Promise<boolean> => {
    try {
        console.log(`🔍 Checking subscription access for sector: ${sectorId}`);
        const { data } = await apiClient.get('/subscriptions/check-access', {
            params: { sectorId },
            withCredentials: true,
        });

        console.log(`📊 Subscription check response:`, data);

        // Handle different response formats
        const hasAccess = data === true || data === false ? data : data.hasAccess || data.access || false;
        console.log(`✅ Subscription access for sector ${sectorId}: ${hasAccess}`);

        return hasAccess;
    } catch (error: any) {
        console.error('❌ Error checking subscription:', {
            sectorId,
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });
        return false;
    }
};

/**
 * Subscribe user to a sector with enhanced error handling
 */
// export const subscribeToSector = async (
//   sectorId: string,
//   planId: string
// ): Promise<SubscriptionResponse> => {
//   try {
//     console.log(`🚀 Subscribing to sector ${sectorId} with plan ${planId}`);

//     const { data } = await apiClient.post(
//       '/subscriptions',
//       { sectorId, planId },
//       { withCredentials: true }
//     );

//     console.log('✅ Subscription created successfully:', {
//       message: data.message,
//       hasPaymentUrl: !!data.payment?.authorization_url,
//       amount: data.invoice?.amount
//     });

//     return data;
//   } catch (error: any) {
//     console.error('❌ Failed to subscribe:', {
//       sectorId,
//       planId,
//       message: error.message,
//       response: error.response?.data,
//       status: error.response?.status
//     });

//     const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to subscribe to sector';
//     throw new Error(errorMessage);
//   }
// };


// In your lib/services/subscriptions.ts - update subscribeToSector function
export const subscribeToSector = async (
    sectorId: string,
    planId: string
): Promise<SubscriptionResponse> => {
    try {
        console.log(`🚀 Subscribing to sector ${sectorId} with plan ${planId}`);

        const { data } = await apiClient.post(
            '/subscriptions',
            { sectorId, planId },
            { withCredentials: true }
        );

        console.log('✅ Subscription response:', data);

        // Handle free subscription (no payment object)
        if (!data.payment && data.subscription?.status === 'ACTIVE') {
            console.log('✅ Free subscription activated without payment');
            return {
                ...data,
                payment: null
            };
        }

        return data;
    } catch (error: any) {
        console.error('❌ Failed to subscribe:', {
            sectorId,
            planId,
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });

        const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to subscribe to sector';
        throw new Error(errorMessage);
    }
};


/**
 * Unsubscribe from a sector
 */
export const unsubscribeFromSector = async (subscriptionId: string): Promise<void> => {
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
};

/**
 * Verify payment after redirect from Paystack
 */
export const verifyPayment = async (reference: string): Promise<any> => {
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

        throw new Error(error.response?.data?.message || 'Failed to verify payment');
    }
};

/**
 * Get user's active subscriptions
 */
export const getUserSubscriptions = async (): Promise<any[]> => {
    try {
        console.log('🔍 Fetching user subscriptions...');

        const { data } = await apiClient.get('/subscriptions', {
            withCredentials: true
        });

        console.log(`✅ Found ${Array.isArray(data) ? data.length : 0} subscriptions`);
        return Array.isArray(data) ? data : [];
    } catch (error: any) {
        console.error('❌ Error fetching subscriptions:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
        });
        return [];
    }
};

/**
 * Get subscription by ID
 */
export const getSubscription = async (subscriptionId: string): Promise<any> => {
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
};