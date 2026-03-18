// services/plan.service.ts
import apiClient from '@/lib/api/client';
import { Plan, CreatePlanDto, UpdatePlanDto } from '@/types/plans';

class PlanService {
  /**
   * Get all plans with optional filters
   */
  async getAllPlans(filters?: {
    isActive?: boolean;
    billingCycle?: string;
  }): Promise<Plan[]> {
    try {
      const params = new URLSearchParams();

      if (filters?.isActive !== undefined) {
        params.append('isActive', filters.isActive.toString());
      }
      if (filters?.billingCycle) {
        params.append('billingCycle', filters.billingCycle);
      }

      const queryString = params.toString();
      const url = queryString ? `/plans?${queryString}` : '/plans';

      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      console.error('Error fetching plans:', error);
      throw error;
    }
  }

  /**
   * Get a single plan by ID
   */
  async getPlanById(id: string): Promise<Plan> {
    try {
      const response = await apiClient.get(`/plans/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching plan ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get a plan by its unique code
   */
  async getPlanByCode(code: string): Promise<Plan> {
    try {
      const response = await apiClient.get(`/plans/code/${code}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching plan ${code}:`, error);
      throw error;
    }
  }

  /**
   * Get only active plans (public endpoint)
   */
  async getActivePlans(): Promise<Plan[]> {
    try {
      const response = await apiClient.get('/plans/active');
      return response.data;
    } catch (error) {
      console.error('Error fetching active plans:', error);
      throw error;
    }
  }

  /**
   * Create a new plan (Admin only)
   */
  async createPlan(planData: CreatePlanDto): Promise<Plan> {
    try {
      const response = await apiClient.post('/plans', planData);
      return response.data;
    } catch (error) {
      console.error('Error creating plan:', error);
      throw error;
    }
  }

  /**
   * Update an existing plan (Admin only)
   */
  async updatePlan(id: string, planData: UpdatePlanDto): Promise<Plan> {
    try {
      const response = await apiClient.patch(`/plans/${id}`, planData);
      return response.data;
    } catch (error) {
      console.error(`Error updating plan ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a plan (Admin only)
   */
  async deletePlan(id: string): Promise<void> {
    try {
      await apiClient.delete(`/plans/${id}`);
    } catch (error) {
      console.error(`Error deleting plan ${id}:`, error);
      throw error;
    }
  }

  /**
   * Toggle plan active status (Admin only)
   */
  async togglePlanStatus(id: string, isActive: boolean): Promise<Plan> {
    try {
      const response = await apiClient.patch(`/plans/${id}/status`, { isActive });
      return response.data;
    } catch (error) {
      console.error(`Error toggling plan status ${id}:`, error);
      throw error;
    }
  }

  /**
   * Format price for display
   */
  formatPrice(plan: Plan): string {
    const price = typeof plan.price === 'number' ? plan.price : parseFloat(plan.price as any);

    if (plan.billingCycle === 'ONE_TIME' || plan.billingCycle === 'LIFETIME') {
      return `₦${price.toLocaleString()}`;
    }

    // Convert billing cycle to lowercase for display
    const cycle = plan.billingCycle.toLowerCase();
    return `₦${price.toLocaleString()}/${cycle}`;
  }

  /**
   * Get a specific feature from plan features
   */
  getFeature(plan: Plan, featureKey: string): any {
    return plan.features?.[featureKey];
  }

  /**
   * Check if plan has a specific feature
   */
  hasFeature(plan: Plan, featureKey: string): boolean {
    return !!this.getFeature(plan, featureKey);
  }

  /**
   * Get common features structure for consistent UI
   */
  getStandardFeatures(): Array<{ key: string; label: string; description: string }> {
    return [
      { key: 'maxQuestions', label: 'Max Questions', description: 'Maximum questions per session' },
      { key: 'maxSessions', label: 'Max Sessions', description: 'Maximum active sessions' },
      { key: 'practiceMode', label: 'Practice Mode', description: 'Access to practice mode' },
      { key: 'detailedAnalytics', label: 'Detailed Analytics', description: 'Advanced performance analytics' },
      { key: 'prioritySupport', label: 'Priority Support', description: 'Priority customer support' },
      { key: 'aiAssistance', label: 'AI Assistance', description: 'AI-powered explanations' },
    ];
  }

  /**
   * Get billing cycle options
   */
  getBillingCycleOptions(): Array<{ value: string; label: string }> {
    return [
      { value: 'MONTHLY', label: 'Monthly' },
      { value: 'YEARLY', label: 'Yearly' },
      { value: 'QUARTERLY', label: 'Quarterly' },
      { value: 'ONE_TIME', label: 'One Time' },
      { value: 'LIFETIME', label: 'Lifetime' },
    ];
  }

  /**
   * Validate plan data before submission
   */
  validatePlanData(data: CreatePlanDto): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.name?.trim()) {
      errors.push('Plan name is required');
    }

    if (!data.code?.trim()) {
      errors.push('Plan code is required');
    }

    if (data.price === undefined || data.price === null) {
      errors.push('Price is required');
    } else if (data.price < 0) {
      errors.push('Price must be a positive number');
    }

    if (!data.billingCycle) {
      errors.push('Billing cycle is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  getRecommendedPlanForSector(sectorIsPremium: boolean, plans: Plan[]): Plan | null {
    if (sectorIsPremium) {
      // For premium sectors, recommend PREMIUM or PRO
      const premiumPlan = plans.find(p => p.code === 'PREMIUM');
      if (premiumPlan) return premiumPlan;

      const proPlan = plans.find(p => p.code === 'PRO');
      if (proPlan) return proPlan;

      // Fallback to any paid plan
      return plans.find(p => Number(p.price) > 0) || null;
    } else {
      // For free sectors, recommend FREE plan
      return plans.find(p => p.code === 'FREE' || Number(p.price) === 0) || null;
    }
  }
}

export const planService = new PlanService();