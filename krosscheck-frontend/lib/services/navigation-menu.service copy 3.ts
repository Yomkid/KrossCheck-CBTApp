// lib/services/navigation-menu.service.ts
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

  /**
   * Returns root-level menus the current user can see, for use as
   * parent menu options in create/edit forms.
   */
  async getAvailableParents(): Promise<NavigationMenu[]> {
    try {
      const response = await this.getMyMenus();
      return (response.allMenus || []).filter(menu => !menu.parentId);
    } catch (error) {
      console.error('Error getting available parents:', error);
      return [];
    }
  },

  /**
   * Fetch the system organization directly from the backend.
   * This is the org where isSystem = true (slug = 'system').
   * Used by the CreateMenuForm to set orgId when scope = 'system'.
   *
   * Previously this was inferred from menu results — that was fragile
   * because a user with no MENU_SYSTEM_* permissions would get empty
   * systemMenus and could never resolve the system org id.
   */
  async getSystemOrganization(): Promise<{ id: string; name: string; isSystem: boolean } | null> {
    try {
      const { data } = await apiClient.get('/orgs/system');
      return data;
    } catch (error) {
      console.error('Error getting system organization:', error);
      return null;
    }
  },

  async getMenuTree(): Promise<NavigationMenu[]> {
    const response = await this.getMyMenus();
    return response.allMenus || [];
  },
};