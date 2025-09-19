// services/menuService.ts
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

export const menuService = {
  /**
   * Fetch menus available for the logged-in user.
   * Includes global menus + org-specific menus
   * filtered by user’s role & permissions.
   */
  async getUserMenus(orgId?: string): Promise<MenuItem[]> {
    try {
      const response = await apiClient.get('/menus/my', {
        params: orgId ? { orgId } : {},
      })

      const data = response.data

      if (Array.isArray(data)) {
        return data
      }

      // Handle backend grouped response
      if (data?.allMenus && Array.isArray(data.allMenus)) {
        return data.allMenus
      }

      if (data?.menus && Array.isArray(data.menus)) {
        return data.menus
      }

      if (data?.items && Array.isArray(data.items)) {
        return data.items
      }

      console.warn("⚠️ Unexpected menu response:", data)
      return []
    } catch (error) {
      console.error('❌ Failed to fetch menus:', error)
      return []
    }
  },



};
