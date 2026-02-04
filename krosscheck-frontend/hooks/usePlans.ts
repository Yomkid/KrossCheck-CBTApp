// hooks/usePlans.ts
import { useState, useEffect, useCallback } from 'react';
import { Plan, UpdatePlanDto } from '@/types/plans';
import { planService } from '@/lib/services/plan.service';

export function usePlans(filters?: {
  isActive?: boolean;
  billingCycle?: string;
}) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await planService.getAllPlans(filters);
      setPlans(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch plans');
      console.error('Error fetching plans:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const refetch = useCallback(() => {
    fetchPlans();
  }, [fetchPlans]);

  return {
    plans,
    loading,
    error,
    refetch,
  };
}

// Hook for active plans (public, no auth required)
export function useActivePlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivePlans = async () => {
      try {
        setLoading(true);
        const data = await planService.getActivePlans();
        setPlans(data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch active plans');
        console.error('Error fetching active plans:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchActivePlans();
  }, []);

  return { plans, loading, error };
}

// Hook for managing a single plan
export function usePlan(id: string) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlan = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await planService.getPlanById(id);
      setPlan(data);
    } catch (err: any) {
      setError(err.message || `Failed to fetch plan ${id}`);
      console.error(`Error fetching plan ${id}:`, err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchPlan();
    }
  }, [id, fetchPlan]);

  const refetch = useCallback(() => {
    fetchPlan();
  }, [fetchPlan]);

  const updatePlan = useCallback(async (planData: UpdatePlanDto) => {
    try {
      const updated = await planService.updatePlan(id, planData);
      setPlan(updated);
      return updated;
    } catch (err: any) {
      throw err;
    }
  }, [id]);

  const deletePlan = useCallback(async () => {
    try {
      await planService.deletePlan(id);
    } catch (err: any) {
      throw err;
    }
  }, [id]);

  const toggleStatus = useCallback(async (isActive: boolean) => {
    try {
      const updated = await planService.togglePlanStatus(id, isActive);
      setPlan(updated);
      return updated;
    } catch (err: any) {
      throw err;
    }
  }, [id]);

  return {
    plan,
    loading,
    error,
    refetch,
    updatePlan,
    deletePlan,
    toggleStatus,
  };
}