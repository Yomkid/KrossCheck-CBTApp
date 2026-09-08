// types/billing.ts

import type {
  Plan,
  SubscriptionProduct,
} from '@/types/plans';

export type BillingSubscriptionStatus =
  | 'ACTIVE'
  | 'PENDING'
  | 'EXPIRED'
  | 'CANCELED'
  | 'CANCELLED'
  | 'PAST_DUE'
  | string;

export interface BillingUserSummary {
  id: string;

  firstName?: string | null;

  lastName?: string | null;

  email: string;
}

export interface BillingOrganizationSummary {
  id: string;

  name: string;

  slug?: string | null;
}

export interface BillingSectorSummary {
  id: string;

  name: string;

  code: string;
}

export interface BillingInvoiceSummary {
  payment: any;
  id: string;

  invoiceNumber: string;

  amount: number | string;

  currency: string;

  status: string;

  dueDate: string;

  paidAt?: string | null;

  createdAt: string;
}

export interface BillingPlanSummary
  extends Pick<
    Plan,
    | 'id'
    | 'name'
    | 'code'
    | 'price'
    | 'billingCycle'
  > {
  subscriptionProduct?:
  | SubscriptionProduct
  | null;
}

export interface BillingSubscriptionSummary {
  id: string;

  userId?: string | null;

  orgId?: string | null;

  sectorId?: string | null;

  planId: string;

  resourceType?: string | null;

  resourceId?: string | null;

  status:
  BillingSubscriptionStatus;

  startDate: string;

  endDate: string;

  createdAt: string;

  plan:
  BillingPlanSummary;

  user?:
  | BillingUserSummary
  | null;

  org?:
  | BillingOrganizationSummary
  | null;

  sector?:
  | BillingSectorSummary
  | null;

  invoices?:
  BillingInvoiceSummary[];
}

export interface BillingRecentInvoice
  extends BillingInvoiceSummary {
  subscription?: {
    id: string;

    plan:
    BillingPlanSummary;

    user?:
    | BillingUserSummary
    | null;

    org?:
    | BillingOrganizationSummary
    | null;
  } | null;
}

export interface BillingOverviewResponse {
  generatedAt: string;

  subscribers: {
    total: number;

    users: number;

    organizations: number;
  };

  subscriptions: {
    total: number;

    active: number;

    pending: number;

    expired: number;

    activeUsers: number;

    activeOrganizations:
    number;

    expiringSoon: number;

    newThisMonth: number;
  };

  revenue: {
    total: number;

    thisMonth: number;

    pending: number;

    paidInvoiceCount:
    number;

    paidInvoicesThisMonth:
    number;

    pendingInvoiceCount:
    number;
  };

  statusBreakdown: {
    status: string;

    count: number;
  }[];

  topPlans: {
    id: string;

    name: string;

    code: string;

    price:
    number | string;

    billingCycle:
    string;

    product?:
    SubscriptionProduct
    | null;

    subscriptionCount:
    number;
  }[];

  recentSubscriptions:
  BillingSubscriptionSummary[];

  recentInvoices:
  BillingRecentInvoice[];

}

export interface BillingSubscriber {
  id: string;

  type:
  | 'USER'
  | 'ORGANIZATION';

  name: string;

  email?: string | null;

  slug?: string | null;

  joinedAt: string;

  subscriptionCount: number;

  activeSubscriptions: number;

  pendingSubscriptions: number;

  expiredSubscriptions: number;

  totalPaid: number;

  latestSubscriptionAt: string;

  subscriptions: {
    id: string;

    status: string;

    startDate: string;

    endDate: string;

    plan: BillingPlanSummary;
  }[];
}

export interface PaginatedBillingSubscribers {
  data: BillingSubscriber[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedBillingSubscriptions {
  data: BillingSubscriptionSummary[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface BillingPayment {
  id: string;

  invoiceId: string;

  amount:
  | number
  | string;

  method: string;

  status: string;

  reference: string;

  processedAt: string;

  createdAt: string;

  paidAt?:
  | string
  | null;
}

export interface BillingInvoice {
  id: string;

  subscriptionId:
  string;

  invoiceNumber?:
  | string
  | null;

  amount:
  | number
  | string;

  currency: string;

  status: string;

  dueDate: string;

  paidAt?:
  | string
  | null;

  createdAt: string;

  payment:
  BillingPayment[];

  subscription:
  BillingSubscriptionSummary;
}

export interface BillingPaymentWithRelations
  extends BillingPayment {
  invoice: BillingInvoice & {
    subscription:
    BillingSubscriptionSummary;
  };
}

export interface BillingAuditActor {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
}

export interface BillingAuditActivity {
  id: string;

  orgId?: string | null;
  userId?: string | null;

  action: string;

  entityType: string;

  entityId?: string | null;

  metadata?: Record<string, any> | null;

  ipAddress?: string | null;
  userAgent?: string | null;

  createdAt: string;

  user?: BillingAuditActor | null;

  org?: {
    id: string;
    name: string;
    slug?: string | null;
  } | null;
}

export interface BillingSubscriptionDetailResponse {
  subscription:
  BillingSubscriptionSummary & {
    canceledAt?: string | null;

    resourceType?: string | null;
    resourceId?: string | null;

    user?: (
      BillingUserSummary & {
        phone?: string | null;
        createdAt?: string;
      }
    ) | null;

    invoices: BillingInvoice[];
  };

  summary: {
    totalPaid: number;

    invoiceCount: number;

    paymentAttempts: number;

    completedPayments: number;

    daysRemaining: number;

    isCurrentlyActive: boolean;
  };

  activity:
  BillingAuditActivity[];
}

export interface PaginatedBillingInvoices {
  data:
  BillingInvoice[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}

export interface PaginatedBillingPayments {
  data:
  BillingPaymentWithRelations[];

  pagination: {
    page: number;

    limit: number;

    total: number;

    totalPages: number;
  };
}

export interface BillingSubscriberDetailResponse {
  type:
  | 'USER'
  | 'ORGANIZATION';

  subscriber: {
    id: string;

    firstName?: string | null;
    lastName?: string | null;

    email?: string | null;
    phone?: string | null;

    name?: string;
    slug?: string | null;

    createdAt: string;
    updatedAt?: string;
  };

  summary: {
    subscriptions: number;

    activeSubscriptions: number;
    pendingSubscriptions: number;
    expiredSubscriptions: number;
    canceledSubscriptions: number;

    totalPaid: number;

    invoiceCount: number;
    paymentAttempts: number;
    completedPayments: number;
  };

  subscriptions:
  BillingSubscriptionSummary[];

  invoices:
  BillingInvoice[];

  payments:
  BillingPaymentWithRelations[];

  activity:
  BillingAuditActivity[];
}

