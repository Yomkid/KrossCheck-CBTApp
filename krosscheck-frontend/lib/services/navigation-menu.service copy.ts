// src/lib/services/navigation-menu.service.ts
import apiClient from '@/lib/api/client';

export interface NavigationMenu {
  id: string;
  title: string; // Changed from 'name' to 'title'
  path: string; // Added path
  icon?: string; // Added icon
  orgId?: string | null;
  permissionId?: string | null;
  parentId?: string | null;
  order: number;
  isVisible: boolean; // Changed from 'isActive' to 'isVisible'
  createdAt: string;
  updatedAt: string;
  children?: NavigationMenu[];
  permission?: any;
}

export interface NavigationMenuItem {
  id?: string;
  title: string; // Changed from 'name' to 'title'
  path: string;
  icon?: string;
  category?: string;
  isVisible: boolean; // Changed from 'isAvailable' to 'isVisible'
  order: number;
  parentId?: string;
  permissionId?: string;
}

export interface CreateNavigationMenuDto {
  title: string; // Changed from 'name' to 'title'
  path: string;
  icon?: string;
  parentId?: string | null;
  order?: number;
  isVisible?: boolean;
  permissionId?: string | null;
}

export interface UpdateNavigationMenuDto {
  title?: string; // Changed from 'name' to 'title'
  path?: string;
  icon?: string;
  parentId?: string | null;
  order?: number;
  isVisible?: boolean;
  permissionId?: string | null;
}

export interface GetMenusResponse {
  globalMenus: NavigationMenu[];
  orgMenus: NavigationMenu[];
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
  }
};