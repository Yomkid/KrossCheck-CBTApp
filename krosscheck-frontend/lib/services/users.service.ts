// lib/services/users.ts
import apiClient from '@/lib/api/client';

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatar?: string;
  role: 'ADMIN' | 'ORG_ADMIN' | 'USER';
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  orgId?: string;
  organization?: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserDto {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role: 'ADMIN' | 'ORG_ADMIN' | 'USER';
  orgId?: string;
  password?: string;
}

export interface UpdateUserDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: 'ADMIN' | 'ORG_ADMIN' | 'USER';
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  orgId?: string;
}

export interface UsersResponse {
  id: any;
  name: any;
  email: any;
  users: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class UserService {
  /**
   * Get all users (admin only)
   */
  async getUsers(id: string, userId: string, options?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: string;
    orgId?: string;
  }): Promise<UsersResponse> {
    try {
      const { data } = await apiClient.get('/users', {
        params: options,
        withCredentials: true,
      });
      return data;
    } catch (error: any) {
      console.error('Failed to fetch users:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch users');
    }
  }

  /**
   * Get users for current organization (org admin only)
   */
  async getOrgUsers(orgId: string, options?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: string;
  }): Promise<UsersResponse> {
    try {
      // Fixed endpoint - using orgs/:orgId/users instead of organizations/:orgId/users
      const { data } = await apiClient.get(`/orgs/${orgId}/users`, {
        params: options,
        withCredentials: true,
      });
      return data;
    } catch (error: any) {
      console.error('Failed to fetch organization users:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch organization users');
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<User> {
    try {
      const { data } = await apiClient.get(`/users/${id}`, {
        withCredentials: true,
      });
      return data;
    } catch (error: any) {
      console.error('Failed to fetch user:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch user');
    }
  }

  /**
   * Create a new user
   */
  async createUser(userData: CreateUserDto): Promise<User> {
    try {
      const { data } = await apiClient.post('/users', userData, {
        withCredentials: true,
      });
      return data;
    } catch (error: any) {
      console.error('Failed to create user:', error);
      throw new Error(error.response?.data?.message || 'Failed to create user');
    }
  }

  /**
   * Update user
   */
  async updateUser(id: string, userData: UpdateUserDto): Promise<User> {
    try {
      const { data } = await apiClient.patch(`/users/${id}`, userData, {
        withCredentials: true,
      });
      return data;
    } catch (error: any) {
      console.error('Failed to update user:', error);
      throw new Error(error.response?.data?.message || 'Failed to update user');
    }
  }

  /**
   * Delete user
   */
  async deleteUser(id: string): Promise<void> {
    try {
      await apiClient.delete(`/users/${id}`, {
        withCredentials: true,
      });
    } catch (error: any) {
      console.error('Failed to delete user:', error);
      throw new Error(error.response?.data?.message || 'Failed to delete user');
    }
  }

  /**
   * Bulk update user status
   */
  async bulkUpdateStatus(userIds: string[], status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'): Promise<void> {
    try {
      await apiClient.patch('/users/bulk/status', {
        userIds,
        status,
      }, {
        withCredentials: true,
      });
    } catch (error: any) {
      console.error('Failed to bulk update users:', error);
      throw new Error(error.response?.data?.message || 'Failed to update users');
    }
  }

  async searchUsers(query: string, limit: number = 10, orgId?: string): Promise<User[]> {
    if (!query || query.length < 2) {
      return [];
    }

    const params: any = { q: query, limit };
    if (orgId) params.orgId = orgId;

    const res = await apiClient.get(`/orgs/${orgId}/users/search`, { params });
    return res.data;
  }
}

export const userService = new UserService();