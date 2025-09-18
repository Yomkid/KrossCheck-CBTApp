import apiClient from '@/lib/api/client';

export interface MenuItem {
  id: string;
  title: string;
  path: string | null;
  icon: string | null;
  orgId: string | null;
  permissionId: string | null;
  parentId: string | null;
  order: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
  children: MenuItem[];
}

export interface UserMenusResponse {
  globalMenus: MenuItem[];
  orgMenus: MenuItem[];
  allMenus: MenuItem[];
}

export const menuService = {
  async getUserMenus(): Promise<UserMenusResponse> {
    try {
      const response = await apiClient.get<UserMenusResponse>('/menus/my');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch menus:', error);
      throw error;
    }
  },
};
