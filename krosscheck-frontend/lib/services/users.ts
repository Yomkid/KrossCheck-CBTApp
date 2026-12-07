import apiClient from '@/lib/api/client';

export interface User {
  avatar: string | Blob | undefined;
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  memberships: {
    role: {
      id: string;
      name: string;
    };
    org: {
      id: string;
      name: string;
    };
  }[];
}

export interface UsersResponse {
  items: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats?: {
    total: number;
    active: number;
    inactive: number;
    suspended: number;
  };
}

export interface UsersQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface CreateUserData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface UpdateUserData {
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

class UserService {
  async getUsers(orgId: string, query: UsersQuery = {}): Promise<UsersResponse> {
    const params = new URLSearchParams();
    
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const response = await apiClient.get(`/orgs/${orgId}/users?${params}`);
    return response.data;
  }

  async getUser(orgId: string, userId: string): Promise<User> {
    const response = await apiClient.get(`/orgs/${orgId}/users/${userId}`);
    return response.data;
  }

  async createUser(orgId: string, userData: CreateUserData): Promise<User> {
    const response = await apiClient.post(`/orgs/${orgId}/users`, userData);
    return response.data;
  }

  async updateUser(orgId: string, userId: string, userData: UpdateUserData): Promise<User> {
    const response = await apiClient.patch(`/orgs/${orgId}/users/${userId}`, userData);
    return response.data;
  }

  async deleteUser(orgId: string, userId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/users/${userId}`);
  }

  async searchUsers(query: string, limit: number = 10, orgId: string): Promise<User[]> {
    if (!orgId) {
      throw new Error('An organization ID is required to search users.');
    }

    if (!query || query.trim().length < 2) {
      return [];
    }

    const params = new URLSearchParams({
      q: query.trim(),
      limit: String(Math.min(Math.max(limit, 1), 50)),
    });

    const response = await apiClient.get(
      `/orgs/${encodeURIComponent(orgId)}/users/search?${params.toString()}`
    );

    return response.data;
  }
}

export const userService = new UserService();
