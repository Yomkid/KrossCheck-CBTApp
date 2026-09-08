// src/lib/services/billing.service.ts
import apiClient from '@/lib/api/client';

import type {
    BillingInvoice,
    BillingOverviewResponse,
    BillingPaymentWithRelations,
    BillingSubscriberDetailResponse,
    BillingSubscriptionDetailResponse,
    PaginatedBillingInvoices,
    PaginatedBillingPayments,
    PaginatedBillingSubscribers,
    PaginatedBillingSubscriptions,
} from '@/types/billing';

export interface Plan {
    id: string;
    name: string;
    code: string;
    price: number;
    billingCycle: 'monthly' | 'yearly';
    description?: string;
    features: string[];
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

// UPDATE: Match the backend SubscriptionStatus enum
export interface Subscription {
    id: string;
    planId: string;
    plan: Plan;
    userId?: string;
    orgId?: string;
    sectorId?: string;
    status: 'ACTIVE' | 'CANCELED' | 'PAST_DUE' | 'INCOMPLETE' | 'TRIALING' | 'EXPIRED' | 'SUSPENDED' | 'PENDING'; // Uppercase to match backend
    startDate: string;
    endDate: string;
    createdAt: string;
    updatedAt: string;
}

export interface Invoice {
    id: string;
    invoiceNumber: string; // Professional invoice number
    subscriptionId: string;
    amount: number;
    currency: string;
    status: 'PENDING' | 'PAID' | 'FAILED';
    dueDate: string;
    paidAt?: string;
    subscription?: Subscription;
    payment?: Payment[];
    createdAt: string;
}

export interface Payment {
    id: string;
    invoiceId: string;
    amount: number;
    method: string;
    status: 'PENDING' | 'COMPLETED' | 'FAILED';
    reference: string;
    processedAt: string;
    paidAt?: string;
    createdAt: string;
}

export interface BillingOverview {
    totalSpent: number;
    activeSubscriptions: number;
    pendingInvoices: number;
    upcomingPayment?: number;
    nextBillingDate?: string;
    subscriptionStatus?: 'ACTIVE' | 'CANCELED' | 'PAST_DUE' | 'INCOMPLETE' | 'TRIALING' | 'EXPIRED' | 'SUSPENDED' | 'PENDING'; // Add this if your backend returns it
}

interface SubscriberFilters {
    search?: string;
    type?: 'user' | 'org';
    status?: string;
    page?: number;
    limit?: number;
}

interface SubscriptionFilters {
    search?: string;
    status?: string;
    planId?: string;
    productId?: string;
    type?: 'user' | 'org';
    expiringSoon?: boolean;
    page?: number;
    limit?: number;
}

interface InvoiceFilters {
    search?: string;
    status?: string;
    planId?: string;
    productId?: string;
    type?: 'user' | 'org';
    page?: number;
    limit?: number;
}

interface PaymentFilters {
    search?: string;
    status?: string;
    method?: string;
    type?: 'user' | 'org';
    page?: number;
    limit?: number;
}

export const billingService = {
    // Plans
    async getPlans(): Promise<Plan[]> {
        const { data } = await apiClient.get('/plans');
        return data;
    },

    async createPlan(planData: Partial<Plan>): Promise<Plan> {
        const { data } = await apiClient.post('/plans', planData);
        return data;
    },

    // Subscriptions
    async getSubscriptions(): Promise<{
        userSubscriptions: Subscription[];
        orgSubscriptions: Subscription[];
    }> {
        const { data } = await apiClient.get('/subscriptions/user/active');
        return data;
    },

    async getPersonalSubscriptions(): Promise<Subscription[]> {
        const { data } = await apiClient.get('/subscriptions/user/personal');
        return data;
    },

    async getOrgSubscriptions(): Promise<Subscription[]> {
        const { data } = await apiClient.get('/subscriptions/org/subscriptions');
        return data;
    },

    async createSubscription(subscriptionData: {
        planId: string;
        sectorId?: string;
        subscriptionType?: 'user' | 'org';
    }): Promise<any> {
        const { data } = await apiClient.post('/subscriptions', subscriptionData);
        return data;
    },

    async checkSectorAccess(sectorId: string): Promise<{ hasAccess: boolean; reason?: string }> {
        const { data } = await apiClient.get(`/subscriptions/check-access?sectorId=${sectorId}`);
        return data;
    },

    async getRecommendedPlan(sectorId: string): Promise<Plan> {
        const { data } = await apiClient.get(`/subscriptions/recommendation/${sectorId}`);
        return data;
    },

    // Payments
    async initializePayment(invoiceId: string, email: string): Promise<{ authorization_url: string; reference: string }> {
        const { data } = await apiClient.post('/payments/initialize', {
            invoiceId,
            email,
        });
        return data;
    },

    async verifyPayment(reference: string): Promise<Payment> {
        const { data } = await apiClient.post('/payments/verify', { reference });
        return data;
    },

    // Invoices - NOW WITH REAL ENDPOINTS
    async getInvoices(): Promise<Invoice[]> {
        const { data } = await apiClient.get('/invoices');
        return data;
    },

    async getInvoice(invoiceId: string): Promise<Invoice> {
        const { data } = await apiClient.get(`/invoices/${invoiceId}`);
        return data;
    },

    async downloadInvoice(invoiceId: string): Promise<Blob> {
        const { data } = await apiClient.get(`/invoices/${invoiceId}/download`, {
            responseType: 'blob'
        });
        return data;
    },

    // Billing Overview - NOW WITH REAL ENDPOINT
    async getBillingOverview(): Promise<BillingOverview> {
        const { data } = await apiClient.get('/billing/overview');
        return data;
    },

    // Payments - NOW WITH REAL ENDPOINTS
    async getPaymentHistory(): Promise<Payment[]> {
        const { data } = await apiClient.get('/payments/history');
        return data;
    },

    async getPayment(paymentId: string): Promise<Payment> {
        const { data } = await apiClient.get(`/payments/${paymentId}`);
        return data;
    },


    async getOverview(): Promise<BillingOverviewResponse> {
        const {
            data,
        } =
            await apiClient.get<BillingOverviewResponse>(
                '/subscriptions/admin/billing/overview',
                {
                    withCredentials:
                        true,
                },
            );

        return data;
    },


    async getSubscribers(
        filters: SubscriberFilters = {},
    ): Promise<PaginatedBillingSubscribers> {
        const { data } =
            await apiClient.get<PaginatedBillingSubscribers>(
                '/subscriptions/admin/billing/subscribers',
                {
                    params: filters,

                    withCredentials: true,
                },
            );

        return data;
    },

    async getAdminSubscriptions(
        filters: SubscriptionFilters = {},
    ): Promise<PaginatedBillingSubscriptions> {
        const { data } =
            await apiClient.get<PaginatedBillingSubscriptions>(
                '/subscriptions/admin/billing/subscriptions',
                {
                    params: filters,

                    withCredentials: true,
                },
            );

        return data;
    },


    async getAdminInvoices(
        filters: InvoiceFilters = {},
    ): Promise<PaginatedBillingInvoices> {
        const { data } =
            await apiClient.get<PaginatedBillingInvoices>(
                '/subscriptions/admin/billing/invoices',
                {
                    params: filters,
                    withCredentials: true,
                },
            );

        return data;
    },


    async getInvoiceById(
        id: string,
    ): Promise<BillingInvoice> {
        const { data } =
            await apiClient.get<BillingInvoice>(
                `/subscriptions/admin/billing/invoices/${id}`,
                {
                    withCredentials: true,
                },
            );

        return data;
    },


    async getPayments(
        filters: PaymentFilters = {},
    ): Promise<PaginatedBillingPayments> {
        const { data } =
            await apiClient.get<PaginatedBillingPayments>(
                '/subscriptions/admin/billing/payments',
                {
                    params: filters,
                    withCredentials: true,
                },
            );

        return data;
    },


    async getPaymentById(
        id: string,
    ): Promise<BillingPaymentWithRelations> {
        const { data } =
            await apiClient.get<BillingPaymentWithRelations>(
                `/subscriptions/admin/billing/payments/${id}`,
                {
                    withCredentials: true,
                },
            );

        return data;
    },

    async cancelSubscription(
        subscriptionId: string,
        reason?: string,
    ) {
        const { data } =
            await apiClient.post(
                `/subscriptions/admin/billing/subscriptions/${subscriptionId}/cancel`,
                {
                    reason,
                },
                {
                    withCredentials:
                        true,
                },
            );

        return data;
    },


    async extendSubscription(
        subscriptionId: string,
        days: number,
        reason?: string,
    ) {
        const { data } =
            await apiClient.post(
                `/subscriptions/admin/billing/subscriptions/${subscriptionId}/extend`,
                {
                    days,
                    reason,
                },
                {
                    withCredentials:
                        true,
                },
            );

        return data;
    },


    async reconcileSubscription(
        subscriptionId: string,
        reason?: string,
    ) {
        const { data } =
            await apiClient.post(
                `/subscriptions/admin/billing/subscriptions/${subscriptionId}/reconcile`,
                {
                    reason,
                },
                {
                    withCredentials:
                        true,
                },
            );

        return data;
    },

    async getSubscriberById(
        type: 'user' | 'org',
        subscriberId: string,
    ): Promise<BillingSubscriberDetailResponse> {
        const { data } =
            await apiClient.get<BillingSubscriberDetailResponse>(
                `/subscriptions/admin/billing/subscribers/${type}/${subscriberId}`,
                {
                    withCredentials:
                        true,
                },
            );

        return data;
    },

    async getSubscriptionById(
        subscriptionId: string,
    ): Promise<BillingSubscriptionDetailResponse> {
        const { data } =
            await apiClient.get<BillingSubscriptionDetailResponse>(
                `/subscriptions/admin/billing/subscriptions/${subscriptionId}`,
                {
                    withCredentials:
                        true,
                },
            );

        return data;
    }
};