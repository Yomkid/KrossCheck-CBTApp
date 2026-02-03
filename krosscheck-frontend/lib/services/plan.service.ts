// services/plan.service.ts
import apiClient from '@/lib/api/client';
import { Plan, CreatePlanDto, UpdatePlanDto } from '@/types/plans';

class PlanService {
  async getAllPlans(): Promise<Plan[]> {
    try {
      const response = await apiClient.get('/plans');
      return response.data;
    } catch (error) {
      console.error('Error fetching plans:', error);
      throw error;
    }
  }

  async getPlanById(id: string): Promise<Plan> {
    try {
      const response = await apiClient.get(`/plans/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching plan ${id}:`, error);
      throw error;
    }
  }

  async createPlan(planData: CreatePlanDto): Promise<Plan> {
    try {
      const response = await apiClient.post('/plans', planData);
      return response.data;
    } catch (error) {
      console.error('Error creating plan:', error);
      throw error;
    }
  }

  async updatePlan(id: string, planData: UpdatePlanDto): Promise<Plan> {
    try {
      const response = await apiClient.patch(`/plans/${id}`, planData);
      return response.data;
    } catch (error) {
      console.error(`Error updating plan ${id}:`, error);
      throw error;
    }
  }

  async deletePlan(id: string): Promise<void> {
    try {
      await apiClient.delete(`/plans/${id}`);
    } catch (error) {
      console.error(`Error deleting plan ${id}:`, error);
      throw error;
    }
  }

  async togglePlanStatus(id: string, isActive: boolean): Promise<Plan> {
    try {
      const response = await apiClient.patch(`/plans/${id}/status`, { isActive });
      return response.data;
    } catch (error) {
      console.error(`Error toggling plan status ${id}:`, error);
      throw error;
    }
  }
}

export const planService = new PlanService();