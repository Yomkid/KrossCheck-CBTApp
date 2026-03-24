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

export interface MenusResponse {
  globalMenus: MenuItem[];
  orgMenus: MenuItem[];
  systemMenus: MenuItem[];
  allMenus: MenuItem[];
}

export const EMPTY_MENUS: MenusResponse = {
  globalMenus: [],
  orgMenus: [],
  systemMenus: [],
  allMenus: [],
};

export const menuService = {
  /**
   * Fetch the structured menu response for the logged-in user.
   * Backend returns { globalMenus, orgMenus, systemMenus, allMenus }.
   * We trust the backend's filtering completely.
   */
  async getMenusStructured(orgId?: string): Promise<MenusResponse> {
    try {
      const response = await apiClient.get('/menus/my', {
        params: orgId ? { orgId } : {},
      });
      const data = response.data;

      if (data?.globalMenus !== undefined) {
        return {
          globalMenus: Array.isArray(data.globalMenus) ? data.globalMenus : [],
          orgMenus:    Array.isArray(data.orgMenus)    ? data.orgMenus    : [],
          systemMenus: Array.isArray(data.systemMenus) ? data.systemMenus : [],
          allMenus:    Array.isArray(data.allMenus)    ? data.allMenus    : [],
        };
      }

      if (Array.isArray(data)) {
        console.warn('⚠️ /menus/my returned flat array — expected structured response');
        return { globalMenus: data, orgMenus: [], systemMenus: [], allMenus: data };
      }

      console.warn('⚠️ Unexpected /menus/my shape:', data);
      return EMPTY_MENUS;
    } catch (error) {
      console.error('❌ Failed to fetch menus:', error);
      return EMPTY_MENUS;
    }
  },

  /** Flat accessor for legacy callers */
  async getUserMenus(orgId?: string): Promise<MenuItem[]> {
    const result = await this.getMenusStructured(orgId);
    return result.allMenus;
  },
};