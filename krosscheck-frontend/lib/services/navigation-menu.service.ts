// src/lib/services/navigation-menu.service.ts
import apiClient from '@/lib/api/client';

export interface NavigationMenu {
  id: string;
  title: string;
  path: string;
  icon?: string;
  orgId?: string | null;
  permissionId?: string | null;
  parentId?: string | null;
  order: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
  children?: NavigationMenu[];
  permission?: any;
  org?: {
    id: string;
    name: string;
    isSystem: boolean;
  };
}

export interface NavigationMenuItem {
  id?: string;
  title: string;
  path: string;
  icon?: string;
  category?: string;
  isVisible: boolean;
  order: number;
  parentId?: string;
  permissionId?: string;
}

export interface CreateNavigationMenuDto {
  title: string;
  path: string;
  icon?: string;
  parentId?: string | null;
  order?: number;
  isVisible?: boolean;
  permissionId?: string | null;
  orgId?: string | null;
}

export interface UpdateNavigationMenuDto {
  title?: string;
  path?: string;
  icon?: string;
  parentId?: string | null;
  order?: number;
  isVisible?: boolean;
  permissionId?: string | null;
  orgId?: string | null;
}

export interface GetMenusResponse {
  globalMenus: NavigationMenu[];
  orgMenus: NavigationMenu[];
  systemMenus: NavigationMenu[];
  allMenus: NavigationMenu[];
}

export const navigationMenuService = {
  async createMenu(dto: CreateNavigationMenuDto): Promise<NavigationMenu> {
    const { data } = await apiClient.post('/menus', dto);
    return data;
  },

  async updateMenu(id: string, dto: UpdateNavigationMenuDto): Promise<NavigationMenu> {
    const { data } = await apiClient.put(`/menus/${id}`, dto);
    return data;
  },

  async deleteMenu(id: string): Promise<void> {
    await apiClient.delete(`/menus/${id}`);
  },

  async getMyMenus(): Promise<GetMenusResponse> {
    const { data } = await apiClient.get('/menus/my');
    return data;
  },

  async getMenu(id: string): Promise<NavigationMenu> {
    const { data } = await apiClient.get(`/menus/${id}`);
    return data;
  },

  async getAvailableParents(orgId?: string): Promise<NavigationMenu[]> {
    try {
      const response = await this.getMyMenus();
      const allMenus = response.allMenus || [];
      
      // Return only root-level menus (no parent) that can be parents
      return allMenus.filter(menu => !menu.parentId);
    } catch (error) {
      console.error('Error getting available parents:', error);
      return [];
    }
  },

  async getSystemOrganization(): Promise<{ id: string; name: string; isSystem: boolean } | null> {
    try {
      const response = await this.getMyMenus();
      
      // Look for system menus in the response
      const systemMenus = response.systemMenus || [];
      
      if (systemMenus.length > 0 && systemMenus[0].org) {
        return {
          id: systemMenus[0].org.id,
          name: systemMenus[0].org.name,
          isSystem: systemMenus[0].org.isSystem
        };
      }
      
      // If no system menus found, check all menus for system org
      const allMenus = response.allMenus || [];
      const systemOrgMenu = allMenus.find(menu => menu.org?.isSystem);
      
      if (systemOrgMenu && systemOrgMenu.org) {
        return {
          id: systemOrgMenu.org.id,
          name: systemOrgMenu.org.name,
          isSystem: systemOrgMenu.org.isSystem
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error getting system organization:', error);
      return null;
    }
  },

  async getMenuTree(): Promise<NavigationMenu[]> {
    const response = await this.getMyMenus();
    return response.allMenus || [];
  }
};