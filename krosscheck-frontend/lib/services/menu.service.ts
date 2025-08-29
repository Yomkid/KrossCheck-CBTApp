import apiClient from '@/lib/api/client';

export interface MenuItem {
  id: string;
  title: string;
  path: string;
  icon: string;
  orgId: string | null;
  permissionId: string | null;
  parentId: string | null;
  order: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
  children: MenuItem[];
}

export const menuService = {
  async getUserMenus(): Promise<MenuItem[]> {
    try {
      const response = await apiClient.get<MenuItem[]>('/menus/my');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch menus:', error);
      throw error;
    }
  },
};