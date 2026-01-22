// lib/services/agent.service.ts
import apiClient from '@/lib/api/client';

// ==================== INTERFACES ====================
export type AgentType = 'INDIVIDUAL' | 'BUSINESS';
export type AgentStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REVOKED' | 'REJECTED' | 'CANCELLED';
export type KycStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
export type KycLevel = 'LEVEL_0' | 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3';

export interface AgentProfile {
  id: string;
  userId: string;
  orgId: string | null;
  status: AgentStatus;
  type: AgentType;
  phone: string | null;
  businessName: string | null;
  businessAddress: string | null;
  bvn: string | null;
  idType: string | null;
  idNumber: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  customCommissionRate: number | null;
  kycStatus: KycStatus;
  kycLevel: KycLevel;
  totalSales: number;
  totalCommission: number;
  submittedAt: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  rejectionReason: string | null;
  suspendedAt: string | null;
  suspendedBy: string | null;
  suspensionReason: string | null;
  referralCode: string | null;
  referredById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgentCommission {
  id: string;
  agentId: string;
  amount: number;
  reference: string;
  service: string;
  serviceProductId: string | null;
  vendedPinId: string | null;
  customerReference: string | null;
  metadata: any;
  createdAt: string;
}

export interface AgentSale {
  id: string;
  reference: string;
  service: string;
  variation: string;
  amount: number;
  status: string;
  customerPhone: string | null;
  customerEmail: string | null;
  createdAt: string;
}

export interface CommissionSummary {
  totalEarned: number;
  totalSales: number;
  thisMonth: number;
  lastMonth: number;
}

export interface AgentAnalytics {
  period: string;
  startDate: string;
  endDate: string;
  totalSales: number;
  totalCommission: number;
  salesByService: {
    service: string;
    serviceCode: string;
    count: number;
    totalAmount: number;
  }[];
}

export interface PaginatedCommissions {
  commissions: AgentCommission[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface PaginatedSales {
  sales: AgentSale[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface PaginatedAgents {
  agents: AgentProfile[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface ApplyAgentDto {
  type: AgentType;
  businessName?: string;
  businessAddress?: string;
  bvn: string;
  idType: 'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE';
  idNumber: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  referralCode?: string;
}

export interface UpdateAgentDto {
  type?: AgentType;
  businessName?: string;
  businessAddress?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
}

export interface ApproveAgentDto {
  customCommissionRate?: number;
  notes?: string;
}

export interface RejectAgentDto {
  reason: string;
  notes?: string;
}

// ==================== HELPER FUNCTIONS ====================
function parseAgent(agent: any): AgentProfile {
  return {
    ...agent,
    totalSales: parseFloat(agent.totalSales || 0),
    totalCommission: parseFloat(agent.totalCommission || 0),
    customCommissionRate: agent.customCommissionRate ? parseFloat(agent.customCommissionRate) : null,
  };
}

function createEmptyPagination() {
  return {
    total: 0,
    page: 1,
    limit: 10,
    pages: 0,
  };
}

// ==================== SERVICE ====================
export const agentService = {
  // ========== USER AGENT ENDPOINTS (from AgentController) ==========

  /**
   * Apply to become an agent
   * POST /agents/apply
   */
  async apply(data: ApplyAgentDto): Promise<{ message: string; agentProfile: AgentProfile }> {
    const { data: response } = await apiClient.post('/agents/apply', data);
    return response;
  },

  /**
   * Get my agent profile
   * GET /agents/profile
   */
  async getMyProfile(): Promise<AgentProfile | null> {
    try {
      const { data } = await apiClient.get('/agents/profile');
      console.log('Get my profile response:', data);
      return parseAgent(data);
    } catch (error: any) {
      console.error('Get my profile error:', error.response?.data || error.message);
      if (error.response?.status === 404) {
        return null; // No agent profile
      }
      throw error;
    }
  },

  /**
   * Update my agent profile
   * PATCH /agents/profile
   */
  async updateProfile(data: UpdateAgentDto): Promise<{ message: string; agentProfile: AgentProfile }> {
    const { data: response } = await apiClient.patch('/agents/profile', data);
    return response;
  },

  /**
   * Cancel my application
   * DELETE /agents/application
   */
  async cancelApplication(): Promise<{ message: string }> {
    const { data } = await apiClient.delete('/agents/application');
    return data;
  },

  // ========== COMMISSIONS & SALES (from AgentController) ==========

  /**
   * Get my commissions
   * GET /agents/commissions
   */
  async getCommissions(params?: {
    page?: number;
    limit?: number;
    service?: string;
  }): Promise<PaginatedCommissions> {
    try {
      const { data } = await apiClient.get('/agents/commissions', { params });
      console.log('Get commissions response:', data);
      
      return {
        commissions: (data.commissions || []).map((c: any) => ({
          ...c,
          amount: parseFloat(c.amount || 0),
        })),
        pagination: data.pagination || createEmptyPagination(),
      };
    } catch (error: any) {
      console.error('Get commissions error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Get commission summary
   * GET /agents/commissions/summary
   */
  async getCommissionSummary(): Promise<CommissionSummary> {
    try {
      const { data } = await apiClient.get('/agents/commissions/summary');
      console.log('Get commission summary response:', data);
      
      return {
        totalEarned: parseFloat(data.totalEarned || 0),
        totalSales: data.totalSales || 0,
        thisMonth: parseFloat(data.thisMonth || 0),
        lastMonth: parseFloat(data.lastMonth || 0),
      };
    } catch (error: any) {
      console.error('Get commission summary error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Get my sales history
   * GET /agents/sales
   */
  async getSales(params?: {
    page?: number;
    limit?: number;
    service?: string;
  }): Promise<PaginatedSales> {
    try {
      const { data } = await apiClient.get('/agents/sales', { params });
      console.log('Get sales response:', data);
      
      return {
        sales: (data.sales || []).map((s: any) => ({
          ...s,
          amount: parseFloat(s.amount || 0),
        })),
        pagination: data.pagination || createEmptyPagination(),
      };
    } catch (error: any) {
      console.error('Get sales error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Get agent analytics
   * GET /agents/analytics
   */
  async getAnalytics(period: 'day' | 'week' | 'month' | 'year' = 'month'): Promise<AgentAnalytics> {
    try {
      const { data } = await apiClient.get('/agents/analytics', {
        params: { period },
      });
      console.log('Get analytics response:', data);
      
      return {
        ...data,
        totalCommission: parseFloat(data.totalCommission || 0),
        salesByService: (data.salesByService || []).map((s: any) => ({
          ...s,
          totalAmount: parseFloat(s.totalAmount || 0),
        })),
      };
    } catch (error: any) {
      console.error('Get analytics error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ========== ADMIN ENDPOINTS (from AgentAdminController) ==========

  /**
   * Get all agent applications (Admin)
   * GET /admin/agents/applications
   */
  async getApplications(params?: {
    status?: AgentStatus;
    page?: number;
    limit?: number;
  }): Promise<PaginatedAgents> {
    try {
      const { data } = await apiClient.get('/admin/agents/applications', { params });
      console.log('Get applications response:', data);
      console.log('Response structure:', {
        hasApplications: !!data.applications,
        hasAgents: !!data.agents,
        isArray: Array.isArray(data),
        hasPagination: !!data.pagination,
      });
      
      // Handle different response structures
      let agents = [];
      let pagination = createEmptyPagination();
      
      if (Array.isArray(data)) {
        // Response is directly an array
        agents = data;
      } else if (data.applications && Array.isArray(data.applications)) {
        // Response has applications property (YOUR API USES THIS)
        agents = data.applications;
        pagination = data.pagination || createEmptyPagination();
      } else if (data.agents && Array.isArray(data.agents)) {
        // Response has agents property
        agents = data.agents;
        pagination = data.pagination || createEmptyPagination();
      } else if (data.data && Array.isArray(data.data)) {
        // Response has data property
        agents = data.data;
        pagination = data.pagination || data.meta || createEmptyPagination();
      } else {
        console.warn('Unexpected response structure from /admin/agents/applications');
      }
      
      return {
        agents: agents.map(parseAgent),
        pagination,
      };
    } catch (error: any) {
      console.error('Get applications error:', error.response?.data || error.message);
      console.error('Full error object:', error);
      throw error;
    }
  },

  /**
   * Get single application (Admin)
   * GET /admin/agents/applications/:applicationId
   */
  async getApplication(applicationId: string): Promise<AgentProfile> {
    try {
      const { data } = await apiClient.get(`/admin/agents/applications/${applicationId}`);
      console.log('Get application response:', data);
      return parseAgent(data);
    } catch (error: any) {
      console.error('Get application error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Approve agent application (Admin)
   * POST /admin/agents/applications/:applicationId/approve
   */
  async approveApplication(
    applicationId: string,
    dto: ApproveAgentDto
  ): Promise<{ message: string; agent: AgentProfile }> {
    const { data } = await apiClient.post(`/admin/agents/applications/${applicationId}/approve`, dto);
    return data;
  },

  /**
   * Reject agent application (Admin)
   * POST /admin/agents/applications/:applicationId/reject
   */
  async rejectApplication(
    applicationId: string,
    dto: RejectAgentDto
  ): Promise<{ message: string; agent: AgentProfile }> {
    const { data } = await apiClient.post(`/admin/agents/applications/${applicationId}/reject`, dto);
    return data;
  },

  /**
   * Get all agents (Admin)
   * GET /admin/agents
   */
  async getAllAgents(params?: {
    status?: AgentStatus;
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<PaginatedAgents> {
    try {
      const { data } = await apiClient.get('/admin/agents', { params });
      console.log('Get all agents response:', data);
      
      // Handle different response structures
      let agents = [];
      let pagination = createEmptyPagination();
      
      if (Array.isArray(data)) {
        agents = data;
      } else if (data.agents && Array.isArray(data.agents)) {
        agents = data.agents;
        pagination = data.pagination || createEmptyPagination();
      } else if (data.applications && Array.isArray(data.applications)) {
        // Some backends might use 'applications' consistently
        agents = data.applications;
        pagination = data.pagination || createEmptyPagination();
      } else if (data.data && Array.isArray(data.data)) {
        agents = data.data;
        pagination = data.pagination || data.meta || createEmptyPagination();
      }
      
      return {
        agents: agents.map(parseAgent),
        pagination,
      };
    } catch (error: any) {
      console.error('Get all agents error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Get single agent (Admin)
   * GET /admin/agents/:agentId
   */
  async getAgent(agentId: string): Promise<AgentProfile> {
    try {
      const { data } = await apiClient.get(`/admin/agents/${agentId}`);
      console.log('Get agent response:', data);
      return parseAgent(data);
    } catch (error: any) {
      console.error('Get agent error:', error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Suspend agent (Admin)
   * POST /admin/agents/:agentId/suspend
   */
  async suspendAgent(agentId: string, reason: string): Promise<{ message: string; agent: AgentProfile }> {
    const { data } = await apiClient.post(`/admin/agents/${agentId}/suspend`, { reason });
    return data;
  },

  /**
   * Reactivate agent (Admin)
   * POST /admin/agents/:agentId/reactivate
   */
  async reactivateAgent(agentId: string): Promise<{ message: string; agent: AgentProfile }> {
    const { data } = await apiClient.post(`/admin/agents/${agentId}/reactivate`);
    return data;
  },

  /**
   * Update agent commission rate (Admin)
   * PATCH /admin/agents/:agentId/commission
   */
  async updateAgentCommission(
    agentId: string,
    commissionRate: number
  ): Promise<{ message: string; agent: AgentProfile }> {
    const { data } = await apiClient.patch(`/admin/agents/${agentId}/commission`, { commissionRate });
    return data;
  },

  /**
   * Get top performing agents (Admin)
   * GET /admin/agents/analytics/top-performers
   */
  async getTopAgents(params?: {
    limit?: number;
    period?: 'month' | 'year';
  }): Promise<AgentProfile[]> {
    try {
      const { data } = await apiClient.get('/admin/agents/analytics/top-performers', { params });
      console.log('Get top agents response:', data);
      
      // Handle different response structures
      let agents = [];
      
      if (Array.isArray(data)) {
        agents = data;
      } else if (data.agents && Array.isArray(data.agents)) {
        agents = data.agents;
      } else if (data.data && Array.isArray(data.data)) {
        agents = data.data;
      }
      
      return agents.map(parseAgent);
    } catch (error: any) {
      console.error('Get top agents error:', error.response?.data || error.message);
      throw error;
    }
  },

  // ========== UTILITY METHODS ==========

  /**
   * Format currency
   */
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount);
  },

  /**
   * Get status badge color
   */
  getStatusColor(status: AgentStatus): string {
    const colors: Record<AgentStatus, string> = {
      PENDING: 'yellow',
      APPROVED: 'green',
      SUSPENDED: 'red',
      REVOKED: 'gray',
      REJECTED: 'red',
      CANCELLED: 'gray',
    };
    return colors[status] || 'gray';
  },

  /**
   * Get status display text
   */
  getStatusText(status: AgentStatus): string {
    const text: Record<AgentStatus, string> = {
      PENDING: 'Pending Review',
      APPROVED: 'Active',
      SUSPENDED: 'Suspended',
      REVOKED: 'Revoked',
      REJECTED: 'Rejected',
      CANCELLED: 'Cancelled',
    };
    return text[status] || status;
  },

  /**
   * Check if agent can perform actions
   */
  canPerformActions(profile: AgentProfile | null): boolean {
    return profile?.status === 'APPROVED';
  },

  /**
   * Check if profile is pending approval
   */
  isPending(profile: AgentProfile | null): boolean {
    return profile?.status === 'PENDING';
  },

  /**
   * Check if application was rejected
   */
  isRejected(profile: AgentProfile | null): boolean {
    return profile?.status === 'REJECTED';
  },
};