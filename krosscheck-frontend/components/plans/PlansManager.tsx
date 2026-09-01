// components/plans/PlansManager.tsx
'use client';

import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  RefreshCw,
  Search,
  Package,
  CreditCard,
  CircleCheckBig,
  CircleAlert,
  Loader2,
  Layers3,
  MoreHorizontal,
} from 'lucide-react';

import {
  Card,
  CardContent,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/system/alert-dialog';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { toast } from 'sonner';

import apiClient from '@/lib/api/client';
import { planService } from '@/lib/services/plan.service';

import type {
  Plan,
} from '@/types/plans';

/* =========================================================
   TYPES
========================================================= */

interface SubscriptionProductOption {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

type PlanWithProduct = Plan & {
  subscriptionProductId?: string | null;

  subscriptionProduct?:
    | SubscriptionProductOption
    | null;

  /**
   * Optional future backend values.
   * If your backend later returns usage counts,
   * this UI will automatically display them.
   */
  sectorCount?: number;
  subscriptionCount?: number;
};

interface PlanFormData {
  name: string;
  code: string;

  price: number;

  billingCycle: string;

  description: string;

  subscriptionProductId: string;
}

interface FormErrors {
  name?: string;
  code?: string;
  price?: string;
  billingCycle?: string;
  description?: string;
  subscriptionProductId?: string;
}

type StatusFilter =
  | 'all'
  | 'active'
  | 'inactive';

type AssignmentFilter =
  | 'all'
  | 'assigned'
  | 'unassigned';

/* =========================================================
   CONFIG
========================================================= */

const BILLING_CYCLES = [
  {
    value: 'daily',
    label: 'Daily',
  },
  {
    value: 'weekly',
    label: 'Weekly',
  },
  {
    value: 'monthly',
    label: 'Monthly',
  },
  {
    value: 'yearly',
    label: 'Yearly',
  },
];

/**
 * Change only this value if your backend controller uses
 * another route.
 *
 * Expected backend:
 *
 * GET /subscription-products
 */
const SUBSCRIPTION_PRODUCTS_ENDPOINT =
  '/subscription-products';

/* =========================================================
   HELPERS
========================================================= */

function getInitialFormData(): PlanFormData {
  return {
    name: '',
    code: '',
    price: 0,
    billingCycle: 'monthly',
    description: '',
    subscriptionProductId: '',
  };
}

function generatePlanCode(
  value: string
): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function formatCurrency(
  amount: number | string
): string {
  const numericAmount =
    Number(amount);

  if (
    Number.isNaN(numericAmount)
  ) {
    return '₦0';
  }

  return new Intl.NumberFormat(
    'en-NG',
    {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  ).format(numericAmount);
}

function formatDate(
  dateString?: string | null
): string {
  if (!dateString) {
    return '—';
  }

  const date =
    new Date(dateString);

  if (
    Number.isNaN(date.getTime())
  ) {
    return '—';
  }

  return date.toLocaleDateString(
    'en-NG',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function PlansManager() {
  /* -------------------------------------------------------
     DATA
  ------------------------------------------------------- */

  const [
    plans,
    setPlans,
  ] = useState<
    PlanWithProduct[]
  >([]);

  const [
    products,
    setProducts,
  ] = useState<
    SubscriptionProductOption[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    productsLoading,
    setProductsLoading,
  ] = useState(false);

  const [
    actionLoading,
    setActionLoading,
  ] = useState(false);

  /* -------------------------------------------------------
     DIALOG STATE
  ------------------------------------------------------- */

  const [
    isCreateDialogOpen,
    setIsCreateDialogOpen,
  ] = useState(false);

  const [
    isEditDialogOpen,
    setIsEditDialogOpen,
  ] = useState(false);

  const [
    selectedPlan,
    setSelectedPlan,
  ] = useState<
    PlanWithProduct | null
  >(null);

  const [
    deletePlanId,
    setDeletePlanId,
  ] = useState<
    string | null
  >(null);

  /* -------------------------------------------------------
     FORM
  ------------------------------------------------------- */

  const [
    formData,
    setFormData,
  ] = useState<PlanFormData>(
    getInitialFormData()
  );

  const [
    errors,
    setErrors,
  ] = useState<FormErrors>(
    {}
  );

  /**
   * Prevent auto-generated code from overwriting
   * a code the admin intentionally typed.
   */
  const [
    codeTouched,
    setCodeTouched,
  ] = useState(false);

  /* -------------------------------------------------------
     FILTERS
  ------------------------------------------------------- */

  const [
    searchQuery,
    setSearchQuery,
  ] = useState('');

  const [
    productFilter,
    setProductFilter,
  ] = useState('all');

  const [
    statusFilter,
    setStatusFilter,
  ] = useState<StatusFilter>(
    'all'
  );

  const [
    billingFilter,
    setBillingFilter,
  ] = useState('all');

  const [
    assignmentFilter,
    setAssignmentFilter,
  ] = useState<AssignmentFilter>(
    'all'
  );

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData =
    async () => {
      setLoading(true);

      try {
        await Promise.all([
          fetchPlans(),
          fetchProducts(),
        ]);
      } finally {
        setLoading(false);
      }
    };

  /* =======================================================
     FETCH PLANS
  ======================================================= */

  const fetchPlans =
    async () => {
      try {
        const data =
          await planService.getAllPlans();

        setPlans(
          Array.isArray(data)
            ? data
            : []
        );
      } catch (error) {
        console.error(
          'Failed to fetch plans:',
          error
        );

        toast.error(
          'Failed to fetch subscription plans'
        );

        setPlans([]);
      }
    };

  /* =======================================================
     FETCH SUBSCRIPTION PRODUCTS
  ======================================================= */

  const fetchProducts =
    async () => {
      try {
        setProductsLoading(true);

        const { data } =
          await apiClient.get(
            SUBSCRIPTION_PRODUCTS_ENDPOINT,
            {
              params: {
                isActive: true,
              },
              withCredentials:
                true,
            }
          );

        const result =
          Array.isArray(data)
            ? data
            : Array.isArray(
                  data?.data
                )
              ? data.data
              : [];

        setProducts(result);
      } catch (error) {
        console.error(
          'Failed to fetch subscription products:',
          error
        );

        setProducts([]);

        toast.error(
          'Subscription products could not be loaded'
        );
      } finally {
        setProductsLoading(false);
      }
    };

  /* =======================================================
     REFRESH
  ======================================================= */

  const handleRefresh =
    async () => {
      setLoading(true);

      try {
        await Promise.all([
          fetchPlans(),
          fetchProducts(),
        ]);

        toast.success(
          'Plans refreshed'
        );
      } finally {
        setLoading(false);
      }
    };

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateForm =
    (): boolean => {
      const newErrors:
        FormErrors = {};

      if (
        !formData.name.trim()
      ) {
        newErrors.name =
          'Plan name is required';
      }

      if (
        !formData.code.trim()
      ) {
        newErrors.code =
          'Plan code is required';
      } else if (
        !/^[A-Z0-9_]+$/.test(
          formData.code
        )
      ) {
        newErrors.code =
          'Use uppercase letters, numbers and underscores only';
      }

      if (
        Number.isNaN(
          Number(
            formData.price
          )
        )
      ) {
        newErrors.price =
          'Enter a valid price';
      } else if (
        Number(
          formData.price
        ) < 0
      ) {
        newErrors.price =
          'Price cannot be negative';
      }

      if (
        !formData.billingCycle
      ) {
        newErrors.billingCycle =
          'Billing cycle is required';
      }

      /**
       * Important for the architecture we built.
       *
       * Do not create new orphan plans.
       */
      if (
        !formData.subscriptionProductId
      ) {
        newErrors.subscriptionProductId =
          'Select the product this plan belongs to';
      }

      setErrors(
        newErrors
      );

      return (
        Object.keys(
          newErrors
        ).length === 0
      );
    };

  /* =======================================================
     FORM HANDLERS
  ======================================================= */

  const handleNameChange = (
    value: string
  ) => {
    setFormData(
      (prev) => {
        const nextCode =
          codeTouched
            ? prev.code
            : generatePlanCode(
                value
              );

        return {
          ...prev,
          name: value,
          code: nextCode,
        };
      }
    );

    setErrors(
      (prev) => ({
        ...prev,
        name: undefined,
      })
    );
  };

  const handleCodeChange = (
    value: string
  ) => {
    setCodeTouched(true);

    setFormData(
      (prev) => ({
        ...prev,
        code: value
          .toUpperCase()
          .replace(
            /[^A-Z0-9_]/g,
            '_'
          ),
      })
    );

    setErrors(
      (prev) => ({
        ...prev,
        code: undefined,
      })
    );
  };

  const handlePriceChange = (
    value: string
  ) => {
    setFormData(
      (prev) => ({
        ...prev,

        price:
          value === ''
            ? 0
            : Number(value),
      })
    );

    setErrors(
      (prev) => ({
        ...prev,
        price: undefined,
      })
    );
  };

  const handleProductChange = (
    value: string
  ) => {
    setFormData(
      (prev) => ({
        ...prev,
        subscriptionProductId:
          value,
      })
    );

    setErrors(
      (prev) => ({
        ...prev,
        subscriptionProductId:
          undefined,
      })
    );
  };

  /* =======================================================
     RESET FORM
  ======================================================= */

  const resetForm = () => {
    setFormData(
      getInitialFormData()
    );

    setErrors({});

    setSelectedPlan(
      null
    );

    setCodeTouched(
      false
    );
  };

  /* =======================================================
     CREATE PLAN
  ======================================================= */

  const handleCreatePlan =
    async () => {
      if (
        !validateForm()
      ) {
        return;
      }

      setActionLoading(
        true
      );

      try {
        const payload = {
          name:
            formData.name.trim(),

          code:
            formData.code.trim(),

          description:
            formData.description.trim() ||
            undefined,

          price:
            Number(
              formData.price
            ),

          billingCycle:
            formData.billingCycle,

          subscriptionProductId:
            formData.subscriptionProductId,
        };

        await planService.createPlan(
          payload
        );

        toast.success(
          'Plan created successfully'
        );

        resetForm();

        setIsCreateDialogOpen(
          false
        );

        /**
         * Refetch instead of manually appending.
         *
         * This ensures subscriptionProduct relation
         * is returned immediately from backend.
         */
        await fetchPlans();
      } catch (error: any) {
        console.error(
          'Failed to create plan:',
          error
        );

        const message =
          error?.response?.data
            ?.message ||
          'Failed to create plan';

        toast.error(
          Array.isArray(
            message
          )
            ? message.join(', ')
            : message
        );
      } finally {
        setActionLoading(
          false
        );
      }
    };

  /* =======================================================
     OPEN EDIT
  ======================================================= */

  const openEditDialog = (
    plan: PlanWithProduct
  ) => {
    setSelectedPlan(
      plan
    );

    setFormData({
      name:
        plan.name,

      code:
        plan.code,

      price:
        Number(
          plan.price
        ),

      billingCycle:
        plan.billingCycle,

      description:
        plan.description ||
        '',

      subscriptionProductId:
        plan.subscriptionProductId ||
        plan.subscriptionProduct
          ?.id ||
        '',
    });

    setCodeTouched(
      true
    );

    setErrors({});

    setIsEditDialogOpen(
      true
    );
  };

  /* =======================================================
     UPDATE PLAN
  ======================================================= */

  const handleUpdatePlan =
    async () => {
      if (
        !selectedPlan ||
        !validateForm()
      ) {
        return;
      }

      setActionLoading(
        true
      );

      try {
        const payload = {
          name:
            formData.name.trim(),

          code:
            formData.code.trim(),

          description:
            formData.description.trim() ||
            undefined,

          price:
            Number(
              formData.price
            ),

          billingCycle:
            formData.billingCycle,

          subscriptionProductId:
            formData.subscriptionProductId,
        };

        await planService.updatePlan(
          selectedPlan.id,
          payload
        );

        toast.success(
          'Plan updated successfully'
        );

        setIsEditDialogOpen(
          false
        );

        resetForm();

        await fetchPlans();
      } catch (error: any) {
        console.error(
          'Failed to update plan:',
          error
        );

        const message =
          error?.response?.data
            ?.message ||
          'Failed to update plan';

        toast.error(
          Array.isArray(
            message
          )
            ? message.join(', ')
            : message
        );
      } finally {
        setActionLoading(
          false
        );
      }
    };

  /* =======================================================
     TOGGLE STATUS
  ======================================================= */

  const handleToggleStatus =
    async (
      plan: PlanWithProduct
    ) => {
      try {
        const updatedPlan =
          await planService.togglePlanStatus(
            plan.id,
            !plan.isActive
          );

        setPlans(
          (prev) =>
            prev.map(
              (current) =>
                current.id ===
                plan.id
                  ? {
                      ...current,
                      ...updatedPlan,
                    }
                  : current
            )
        );

        toast.success(
          plan.isActive
            ? 'Plan deactivated'
            : 'Plan activated'
        );
      } catch (error: any) {
        console.error(
          'Failed to update plan status:',
          error
        );

        toast.error(
          error?.response?.data
            ?.message ||
            'Failed to update plan status'
        );
      }
    };

  /* =======================================================
     DELETE PLAN
  ======================================================= */

  const handleDeletePlan =
    async () => {
      if (
        !deletePlanId
      ) {
        return;
      }

      setActionLoading(
        true
      );

      try {
        await planService.deletePlan(
          deletePlanId
        );

        setPlans(
          (prev) =>
            prev.filter(
              (plan) =>
                plan.id !==
                deletePlanId
            )
        );

        toast.success(
          'Plan deleted successfully'
        );

        setDeletePlanId(
          null
        );
      } catch (error: any) {
        console.error(
          'Failed to delete plan:',
          error
        );

        const message =
          error?.response?.data
            ?.message ||
          'This plan could not be deleted. Deactivate it instead if it is already in use.';

        toast.error(
          Array.isArray(
            message
          )
            ? message.join(', ')
            : message
        );
      } finally {
        setActionLoading(
          false
        );
      }
    };

  /* =======================================================
     CALCULATED STATS
  ======================================================= */

  const activePlans =
    useMemo(
      () =>
        plans.filter(
          (plan) =>
            plan.isActive
        ),
      [plans]
    );

  const unassignedPlans =
    useMemo(
      () =>
        plans.filter(
          (plan) =>
            !plan
              .subscriptionProductId &&
            !plan
              .subscriptionProduct
        ),
      [plans]
    );

  const uniqueProductCount =
    useMemo(() => {
      const ids =
        new Set<string>();

      plans.forEach(
        (plan) => {
          const productId =
            plan
              .subscriptionProductId ||
            plan
              .subscriptionProduct
              ?.id;

          if (
            productId
          ) {
            ids.add(
              productId
            );
          }
        }
      );

      return ids.size;
    }, [plans]);

  /* =======================================================
     FILTER PLANS
  ======================================================= */

  const filteredPlans =
    useMemo(() => {
      const query =
        searchQuery
          .trim()
          .toLowerCase();

      return plans.filter(
        (plan) => {
          const product =
            plan.subscriptionProduct;

          const matchesSearch =
            !query ||
            plan.name
              .toLowerCase()
              .includes(
                query
              ) ||
            plan.code
              .toLowerCase()
              .includes(
                query
              ) ||
            product?.name
              ?.toLowerCase()
              .includes(
                query
              ) ||
            product?.key
              ?.toLowerCase()
              .includes(
                query
              );

          const planProductId =
            plan
              .subscriptionProductId ||
            product?.id ||
            '';

          const matchesProduct =
            productFilter ===
              'all' ||
            planProductId ===
              productFilter;

          const matchesStatus =
            statusFilter ===
              'all' ||
            (
              statusFilter ===
                'active' &&
              plan.isActive
            ) ||
            (
              statusFilter ===
                'inactive' &&
              !plan.isActive
            );

          const matchesBilling =
            billingFilter ===
              'all' ||
            plan.billingCycle ===
              billingFilter;

          const assigned =
            Boolean(
              plan
                .subscriptionProductId ||
              plan
                .subscriptionProduct
            );

          const matchesAssignment =
            assignmentFilter ===
              'all' ||
            (
              assignmentFilter ===
                'assigned' &&
              assigned
            ) ||
            (
              assignmentFilter ===
                'unassigned' &&
              !assigned
            );

          return (
            matchesSearch &&
            matchesProduct &&
            matchesStatus &&
            matchesBilling &&
            matchesAssignment
          );
        }
      );
    }, [
      plans,
      searchQuery,
      productFilter,
      statusFilter,
      billingFilter,
      assignmentFilter,
    ]);

  /* =======================================================
     CLEAR FILTERS
  ======================================================= */

  const clearFilters =
    () => {
      setSearchQuery('');
      setProductFilter(
        'all'
      );
      setStatusFilter(
        'all'
      );
      setBillingFilter(
        'all'
      );
      setAssignmentFilter(
        'all'
      );
    };

  const hasActiveFilters =
    searchQuery ||
    productFilter !==
      'all' ||
    statusFilter !==
      'all' ||
    billingFilter !==
      'all' ||
    assignmentFilter !==
      'all';

  /* =======================================================
     PLAN FORM
  ======================================================= */

  const renderPlanForm =
    () => (
      <div className="space-y-5 py-2">

        {/* Product */}
        <div className="space-y-2">
          <Label htmlFor="subscriptionProductId">
            Subscription Product
            <span className="text-red-500 ml-1">
              *
            </span>
          </Label>

          <select
            id="subscriptionProductId"
            value={
              formData.subscriptionProductId
            }
            onChange={(
              event
            ) =>
              handleProductChange(
                event.target
                  .value
              )
            }
            disabled={
              productsLoading
            }
            className={`
              flex h-10 w-full rounded-md
              border bg-background px-3 py-2
              text-sm outline-none
              transition-colors
              focus:ring-2 focus:ring-ring

              ${
                errors.subscriptionProductId
                  ? 'border-red-500'
                  : 'border-input'
              }
            `}
          >
            <option value="">
              {productsLoading
                ? 'Loading products...'
                : 'Select subscription product'}
            </option>

            {products.map(
              (product) => (
                <option
                  key={
                    product.id
                  }
                  value={
                    product.id
                  }
                >
                  {product.name}
                  {' — '}
                  {product.key}
                </option>
              )
            )}
          </select>

          {errors.subscriptionProductId && (
            <p className="text-xs text-red-500">
              {
                errors.subscriptionProductId
              }
            </p>
          )}

          {formData.subscriptionProductId && (
            <ProductDescription
              product={
                products.find(
                  (product) =>
                    product.id ===
                    formData.subscriptionProductId
                ) || null
              }
            />
          )}
        </div>

        {/* Name */}
        <div className="space-y-2">
          <Label htmlFor="plan-name">
            Plan Name
            <span className="text-red-500 ml-1">
              *
            </span>
          </Label>

          <Input
            id="plan-name"
            value={
              formData.name
            }
            onChange={(
              event
            ) =>
              handleNameChange(
                event.target
                  .value
              )
            }
            placeholder="e.g. FPI Entrance Access"
            className={
              errors.name
                ? 'border-red-500'
                : ''
            }
          />

          {errors.name && (
            <p className="text-xs text-red-500">
              {
                errors.name
              }
            </p>
          )}
        </div>

        {/* Code */}
        <div className="space-y-2">
          <Label htmlFor="plan-code">
            Plan Code
            <span className="text-red-500 ml-1">
              *
            </span>
          </Label>

          <Input
            id="plan-code"
            value={
              formData.code
            }
            onChange={(
              event
            ) =>
              handleCodeChange(
                event.target
                  .value
              )
            }
            placeholder="FPI_ENTRANCE_ACCESS"
            className={`font-mono ${
              errors.code
                ? 'border-red-500'
                : ''
            }`}
          />

          {errors.code ? (
            <p className="text-xs text-red-500">
              {
                errors.code
              }
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Used as a stable
              identifier. Authorization
              should not depend on this
              code.
            </p>
          )}
        </div>

        {/* Price + Billing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <div className="space-y-2">
            <Label htmlFor="plan-price">
              Price
              <span className="text-red-500 ml-1">
                *
              </span>
            </Label>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                ₦
              </span>

              <Input
                id="plan-price"
                type="number"
                min="0"
                step="1"
                value={
                  formData.price
                }
                onChange={(
                  event
                ) =>
                  handlePriceChange(
                    event.target
                      .value
                  )
                }
                className={`pl-8 ${
                  errors.price
                    ? 'border-red-500'
                    : ''
                }`}
              />
            </div>

            {errors.price && (
              <p className="text-xs text-red-500">
                {
                  errors.price
                }
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="billing-cycle">
              Billing Cycle
              <span className="text-red-500 ml-1">
                *
              </span>
            </Label>

            <select
              id="billing-cycle"
              value={
                formData.billingCycle
              }
              onChange={(
                event
              ) => {
                setFormData(
                  (prev) => ({
                    ...prev,
                    billingCycle:
                      event
                        .target
                        .value,
                  })
                );

                setErrors(
                  (prev) => ({
                    ...prev,
                    billingCycle:
                      undefined,
                  })
                );
              }}
              className={`
                flex h-10 w-full rounded-md
                border bg-background
                px-3 py-2 text-sm
                outline-none
                focus:ring-2
                focus:ring-ring

                ${
                  errors.billingCycle
                    ? 'border-red-500'
                    : 'border-input'
                }
              `}
            >
              {BILLING_CYCLES.map(
                (cycle) => (
                  <option
                    key={
                      cycle.value
                    }
                    value={
                      cycle.value
                    }
                  >
                    {
                      cycle.label
                    }
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="plan-description">
            Description
          </Label>

          <Textarea
            id="plan-description"
            value={
              formData.description
            }
            onChange={(
              event
            ) =>
              setFormData(
                (prev) => ({
                  ...prev,
                  description:
                    event
                      .target
                      .value,
                })
              )
            }
            placeholder="Explain what this plan provides and where it should be used..."
            rows={4}
          />
        </div>

        {/* Preview */}
        <div className="rounded-xl border bg-muted/30 p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Preview
          </p>

          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-semibold truncate">
                {formData.name ||
                  'New Plan'}
              </p>

              <p className="text-xs font-mono text-muted-foreground mt-1">
                {formData.code ||
                  'PLAN_CODE'}
              </p>
            </div>

            <div className="text-right flex-shrink-0">
              <p className="font-bold text-lg">
                {formatCurrency(
                  formData.price
                )}
              </p>

              <p className="text-xs text-muted-foreground capitalize">
                {
                  formData.billingCycle
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    );

  /* =======================================================
     LOADING PAGE
  ======================================================= */

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">

            <div className="h-20 bg-white rounded-2xl border animate-pulse" />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(
                (item) => (
                  <div
                    key={item}
                    className="h-28 bg-white rounded-2xl border animate-pulse"
                  />
                )
              )}
            </div>

            <div className="h-96 bg-white rounded-2xl border animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="min-h-screen bg-slate-50">

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">

          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                <CreditCard className="h-4 w-4" />
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Subscription Plans
              </h1>
            </div>

            <p className="text-sm text-slate-500 max-w-2xl mt-2">
              Manage pricing, billing cycles and product-specific access across KrossCheck.
            </p>
          </div>

          <div className="flex items-center gap-2">

            <Button
              variant="outline"
              onClick={
                handleRefresh
              }
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>

            <Dialog
              open={
                isCreateDialogOpen
              }
              onOpenChange={(
                open
              ) => {
                setIsCreateDialogOpen(
                  open
                );

                if (!open) {
                  resetForm();
                }
              }}
            >
              <DialogTrigger
                asChild
              >
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Plan
                </Button>
              </DialogTrigger>

              <DialogContent className="sm:max-w-[620px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    Create Subscription Plan
                  </DialogTitle>

                  <DialogDescription>
                    Create a plan and assign it to the product that should use it.
                  </DialogDescription>
                </DialogHeader>

                {renderPlanForm()}

                <DialogFooter>
                  <Button
                    variant="outline"
                    disabled={
                      actionLoading
                    }
                    onClick={() =>
                      setIsCreateDialogOpen(
                        false
                      )
                    }
                  >
                    Cancel
                  </Button>

                  <Button
                    disabled={
                      actionLoading
                    }
                    onClick={
                      handleCreatePlan
                    }
                  >
                    {actionLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Plan
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* =================================================
            SUMMARY CARDS
        ================================================= */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">

          <SummaryCard
            title="Total Plans"
            value={
              plans.length
            }
            icon={
              Layers3
            }
          />

          <SummaryCard
            title="Active Plans"
            value={
              activePlans.length
            }
            icon={
              CircleCheckBig
            }
          />

          <SummaryCard
            title="Products"
            value={
              uniqueProductCount
            }
            icon={
              Package
            }
          />

          <SummaryCard
            title="Unassigned"
            value={
              unassignedPlans.length
            }
            icon={
              CircleAlert
            }
            warning={
              unassignedPlans.length >
              0
            }
          />
        </div>

        {/* =================================================
            IMPORTANT WARNING
        ================================================= */}

        {unassignedPlans.length >
          0 && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 flex items-start gap-3">
            <CircleAlert className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />

            <div>
              <p className="font-semibold text-amber-900 text-sm">
                {unassignedPlans.length}{' '}
                plan
                {unassignedPlans.length !==
                1
                  ? 's are'
                  : ' is'}{' '}
                not assigned to a subscription product.
              </p>

              <p className="text-xs sm:text-sm text-amber-700 mt-1">
                Unassigned plans will not appear in product-specific selectors such as the CBT Sector plan dropdown.
              </p>
            </div>
          </div>
        )}

        {/* =================================================
            FILTER PANEL
        ================================================= */}

        <Card className="border-slate-200 shadow-sm mb-5">
          <CardContent className="p-4">

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">

              {/* Search */}
              <div className="relative sm:col-span-2 lg:col-span-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

                <Input
                  value={
                    searchQuery
                  }
                  onChange={(
                    event
                  ) =>
                    setSearchQuery(
                      event.target
                        .value
                    )
                  }
                  placeholder="Search plans..."
                  className="pl-9"
                />
              </div>

              {/* Product */}
              <select
                value={
                  productFilter
                }
                onChange={(
                  event
                ) =>
                  setProductFilter(
                    event.target
                      .value
                  )
                }
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">
                  All Products
                </option>

                {products.map(
                  (product) => (
                    <option
                      key={
                        product.id
                      }
                      value={
                        product.id
                      }
                    >
                      {
                        product.name
                      }
                    </option>
                  )
                )}
              </select>

              {/* Status */}
              <select
                value={
                  statusFilter
                }
                onChange={(
                  event
                ) =>
                  setStatusFilter(
                    event.target
                      .value as StatusFilter
                  )
                }
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">
                  All Status
                </option>

                <option value="active">
                  Active
                </option>

                <option value="inactive">
                  Inactive
                </option>
              </select>

              {/* Billing */}
              <select
                value={
                  billingFilter
                }
                onChange={(
                  event
                ) =>
                  setBillingFilter(
                    event.target
                      .value
                  )
                }
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">
                  All Billing
                </option>

                {BILLING_CYCLES.map(
                  (cycle) => (
                    <option
                      key={
                        cycle.value
                      }
                      value={
                        cycle.value
                      }
                    >
                      {
                        cycle.label
                      }
                    </option>
                  )
                )}
              </select>

              {/* Assignment */}
              <select
                value={
                  assignmentFilter
                }
                onChange={(
                  event
                ) =>
                  setAssignmentFilter(
                    event.target
                      .value as AssignmentFilter
                  )
                }
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">
                  All Assignment
                </option>

                <option value="assigned">
                  Assigned
                </option>

                <option value="unassigned">
                  Unassigned
                </option>
              </select>
            </div>

            {hasActiveFilters && (
              <div className="flex justify-end mt-3">
                <button
                  type="button"
                  onClick={
                    clearFilters
                  }
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Clear filters
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* =================================================
            PLAN LIST HEADER
        ================================================= */}

        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-semibold text-slate-900">
              Plans
            </h2>

            <p className="text-xs text-slate-500">
              Showing{' '}
              {
                filteredPlans.length
              }{' '}
              of{' '}
              {
                plans.length
              }
            </p>
          </div>
        </div>

        {/* =================================================
            EMPTY STATE
        ================================================= */}

        {filteredPlans.length ===
        0 ? (
          <Card className="border-slate-200 shadow-sm">
            <CardContent className="py-16 text-center">

              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <CreditCard className="h-6 w-6 text-slate-400" />
              </div>

              <h3 className="font-semibold text-slate-900">
                No plans found
              </h3>

              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                {plans.length ===
                0
                  ? 'Create your first subscription plan.'
                  : 'No plans match the current filters.'}
              </p>

              {hasActiveFilters && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={
                    clearFilters
                  }
                >
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">

            {filteredPlans.map(
              (plan) => (
                <PlanRow
                  key={
                    plan.id
                  }
                  plan={
                    plan
                  }
                  onEdit={() =>
                    openEditDialog(
                      plan
                    )
                  }
                  onToggle={() =>
                    handleToggleStatus(
                      plan
                    )
                  }
                  onDelete={() =>
                    setDeletePlanId(
                      plan.id
                    )
                  }
                />
              )
            )}
          </div>
        )}

        {/* =================================================
            EDIT DIALOG
        ================================================= */}

        <Dialog
          open={
            isEditDialogOpen
          }
          onOpenChange={(
            open
          ) => {
            setIsEditDialogOpen(
              open
            );

            if (!open) {
              resetForm();
            }
          }}
        >
          <DialogContent className="sm:max-w-[620px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Edit Plan
              </DialogTitle>

              <DialogDescription>
                Update pricing, billing and product assignment.
              </DialogDescription>
            </DialogHeader>

            {renderPlanForm()}

            <DialogFooter>
              <Button
                variant="outline"
                disabled={
                  actionLoading
                }
                onClick={() =>
                  setIsEditDialogOpen(
                    false
                  )
                }
              >
                Cancel
              </Button>

              <Button
                disabled={
                  actionLoading
                }
                onClick={
                  handleUpdatePlan
                }
              >
                {actionLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4 mr-2" />
                    Update Plan
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* =================================================
            DELETE CONFIRMATION
        ================================================= */}

        <AlertDialog
          open={
            Boolean(
              deletePlanId
            )
          }
          onOpenChange={(
            open
          ) => {
            if (!open) {
              setDeletePlanId(
                null
              );
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete this plan?
              </AlertDialogTitle>

              <AlertDialogDescription>
                Plans may already be referenced by sectors, subscriptions or invoices. If this plan has been used, the backend may reject deletion. In that case, deactivate the plan instead.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel
                disabled={
                  actionLoading
                }
              >
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                disabled={
                  actionLoading
                }
                onClick={
                  handleDeletePlan
                }
                className="bg-red-600 hover:bg-red-700"
              >
                {actionLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Plan
                  </>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </div>
    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  title,
  value,
  icon: Icon,
  warning = false,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  warning?: boolean;
}) {
  return (
    <Card
      className={`
        shadow-sm
        ${
          warning
            ? 'border-amber-200 bg-amber-50/50'
            : 'border-slate-200 bg-white'
        }
      `}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between">

          <div>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              {title}
            </p>

            <p className="text-2xl font-bold text-slate-900 mt-1">
              {value}
            </p>
          </div>

          <div
            className={`
              w-9 h-9 rounded-xl
              flex items-center justify-center

              ${
                warning
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-100 text-slate-600'
              }
            `}
          >
            <Icon className="h-4 w-4" />
          </div>

        </div>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   PRODUCT DESCRIPTION
========================================================= */

function ProductDescription({
  product,
}: {
  product:
    | SubscriptionProductOption
    | null;
}) {
  if (!product) {
    return null;
  }

  return (
    <div className="rounded-lg bg-blue-50 border border-blue-100 px-3 py-2.5">
      <div className="flex items-start gap-2">

        <Package className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />

        <div>
          <p className="text-xs font-semibold text-blue-900">
            {
              product.name
            }
          </p>

          <p className="text-[11px] font-mono text-blue-700 mt-0.5">
            {
              product.key
            }
          </p>

          {product.description && (
            <p className="text-xs text-blue-700 mt-1">
              {
                product.description
              }
            </p>
          )}

          {product.key ===
            'CBT_SECTOR_ACCESS' && (
            <p className="text-xs text-blue-700 mt-1">
              Plans under this product can be assigned as a sector&apos;s required subscription plan.
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

/* =========================================================
   PLAN ROW
========================================================= */

function PlanRow({
  plan,
  onEdit,
  onToggle,
  onDelete,
}: {
  plan: PlanWithProduct;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const product =
    plan.subscriptionProduct;

  const isAssigned =
    Boolean(
      plan.subscriptionProductId ||
      product
    );

  return (
    <Card
      className={`
        shadow-sm transition-all hover:shadow-md

        ${
          !isAssigned
            ? 'border-amber-200'
            : 'border-slate-200'
        }
      `}
    >
      <CardContent className="p-4 sm:p-5">

        <div className="flex flex-col lg:flex-row lg:items-center gap-4">

          {/* -----------------------------------------------
              PLAN IDENTITY
          ------------------------------------------------ */}

          <div className="flex items-start gap-3 flex-1 min-w-0">

            <div
              className={`
                w-11 h-11 rounded-xl
                flex items-center justify-center
                flex-shrink-0

                ${
                  plan.isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-400'
                }
              `}
            >
              <CreditCard className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">

              <div className="flex items-center gap-2 flex-wrap">

                <h3 className="font-semibold text-slate-900 truncate">
                  {
                    plan.name
                  }
                </h3>

                {plan.isActive ? (
                  <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">
                    Active
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                  >
                    Inactive
                  </Badge>
                )}

                {!isAssigned && (
                  <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-0">
                    Unassigned
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <code className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  {
                    plan.code
                  }
                </code>

                <span className="text-xs text-slate-400">
                  Created{' '}
                  {formatDate(
                    plan.createdAt
                  )}
                </span>
              </div>

              {plan.description && (
                <p className="text-xs text-slate-500 mt-2 line-clamp-2 max-w-2xl">
                  {
                    plan.description
                  }
                </p>
              )}
            </div>
          </div>

          {/* -----------------------------------------------
              PRODUCT
          ------------------------------------------------ */}

          <div className="lg:w-[220px]">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
              Product
            </p>

            {product ? (
              <div>
                <p className="text-sm font-medium text-slate-800 truncate">
                  {
                    product.name
                  }
                </p>

                <p className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
                  {
                    product.key
                  }
                </p>
              </div>
            ) : (
              <span className="text-sm font-medium text-amber-700">
                Not assigned
              </span>
            )}
          </div>

          {/* -----------------------------------------------
              PRICE
          ------------------------------------------------ */}

          <div className="lg:w-[150px]">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
              Price
            </p>

            <p className="text-lg font-bold text-slate-900">
              {formatCurrency(
                plan.price
              )}
            </p>

            <p className="text-xs text-slate-400 capitalize">
              {
                plan.billingCycle
              }
            </p>
          </div>

          {/* -----------------------------------------------
              USAGE
          ------------------------------------------------ */}

          <div className="lg:w-[120px]">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
              Usage
            </p>

            {typeof plan.sectorCount ===
              'number' ||
            typeof plan.subscriptionCount ===
              'number' ? (
              <div className="text-xs text-slate-600 space-y-0.5">
                <p>
                  {
                    plan.sectorCount ??
                    0
                  }{' '}
                  sectors
                </p>

                <p>
                  {
                    plan.subscriptionCount ??
                    0
                  }{' '}
                  subscriptions
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                —
              </p>
            )}
          </div>

          {/* -----------------------------------------------
              ACTIONS
          ------------------------------------------------ */}

          <div className="flex items-center justify-end gap-2 lg:w-[100px]">

            <Button
              variant="outline"
              size="sm"
              onClick={
                onEdit
              }
            >
              <Edit className="h-3.5 w-3.5 sm:mr-1.5" />

              <span className="hidden sm:inline">
                Edit
              </span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                asChild
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
              >
                <DropdownMenuItem
                  onClick={
                    onToggle
                  }
                >
                  {plan.isActive ? (
                    <>
                      <X className="h-4 w-4 mr-2" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Activate
                    </>
                  )}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={
                    onDelete
                  }
                  className="text-red-600 focus:text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

          </div>

        </div>
      </CardContent>
    </Card>
  );
}