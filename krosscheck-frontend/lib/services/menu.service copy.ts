// lib/services/menu.service.ts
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
  org?: { id: string; isSystem: boolean } | null;
  permission?: { id: string; name: string } | null;
}

export const menuService = {
  /**
   * Fetch menus for the logged-in user.
   *
   * The backend always returns globalMenus (orgId = null) for every user.
   * If orgId is provided, org-specific menus are added on top.
   * If the user has MENU_SYSTEM_* permissions, system menus are added too.
   *
   * We return allMenus so the sidebar can split them by type itself.
   */
  async getUserMenus(orgId?: string): Promise<MenuItem[]> {
    try {
      const response = await apiClient.get('/menus/my', {
        // orgId param is optional — backend handles undefined gracefully
        params: orgId ? { orgId } : {},
      });

      const data = response.data;

      // Backend returns { globalMenus, orgMenus, systemMenus, allMenus }
      // We use allMenus — sidebars split by m.orgId themselves
      if (data?.allMenus && Array.isArray(data.allMenus)) {
        return data.allMenus;
      }

      // Fallback: if backend ever returns a flat array
      if (Array.isArray(data)) {
        return data;
      }

      console.warn('⚠️ Unexpected menu response shape:', data);
      return [];
    } catch (error) {
      console.error('❌ Failed to fetch menus:', error);
      return [];
    }
  },
};