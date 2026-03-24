// lib/services/navigation-menu.service.ts
import apiClient from '@/lib/api/client';

// ─── Types ────────────────────────────────────────────────────────────────────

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
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  children?: NavigationMenu[];
  permission?: { id: string; name: string } | null;
  org?: { id: string; name: string; isSystem: boolean } | null;
  menuOverrides?: MenuOverrideRecord[];
}

export interface MenuOverrideRecord {
  id: string;
  menuId: string;
  orgId: string | null;
  isVisible: boolean;
  reason?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  org?: { id: string; name: string; slug: string } | null;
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
  isDefault?: boolean;
}

export interface UpdateNavigationMenuDto {
  title?: string;
  path?: string;
  icon?: string;
  parentId?: string | null;
  order?: number;
  isVisible?: boolean;
  permissionId?: string | null;
  // orgId and isDefault excluded — scope cannot change on edit
}

export interface SetMenuOverrideDto {
  scope: 'platform' | 'org';
  orgId?: string;
  isVisible: boolean;
  reason?: string;
}

export interface GetMenusResponse {
  globalMenus: NavigationMenu[];
  orgMenus: NavigationMenu[];
  systemMenus: NavigationMenu[];
  allMenus: NavigationMenu[];
}

export interface RoleMenuAssignment {
  id: string;
  orgId: string;
  roleId: string;
  menuId: string;
  isActive: boolean;
  assignedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  menu?: NavigationMenu;
}

export interface AssignMenusToRoleDto {
  menuIds: string[];
  orgId: string;
}

export interface ToggleRoleMenuDto {
  menuId: string;
  orgId: string;
  isActive: boolean;
}

export interface OrgMenuPermission {
  id: string;
  orgId: string;
  canCreateMenu: boolean;
  grantedBy?: string | null;
  grantedAt?: string | null;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const navigationMenuService = {

  // ── System admin: menu CRUD ────────────────────────────────────────────────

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

  async getMenu(id: string): Promise<NavigationMenu> {
    const { data } = await apiClient.get(`/menus/${id}`);
    return data;
  },

  // ── Every user: sidebar menus ──────────────────────────────────────────────

  async getMyMenus(): Promise<GetMenusResponse> {
    const { data } = await apiClient.get('/menus/my');
    return {
      globalMenus: Array.isArray(data?.globalMenus) ? data.globalMenus : [],
      orgMenus:    Array.isArray(data?.orgMenus)    ? data.orgMenus    : [],
      systemMenus: Array.isArray(data?.systemMenus) ? data.systemMenus : [],
      allMenus:    Array.isArray(data?.allMenus)    ? data.allMenus    : [],
    };
  },

  // ── System admin: all menus (toggle/manage tab) ────────────────────────────

  async getAllMenus(): Promise<NavigationMenu[]> {
    const { data } = await apiClient.get('/menus/all');
    return Array.isArray(data) ? data : [];
  },

  // ── System admin: overrides ────────────────────────────────────────────────

  /**
   * Get all overrides for a specific menu.
   */
  async getMenuOverrides(menuId: string): Promise<MenuOverrideRecord[]> {
    const { data } = await apiClient.get(`/menus/${menuId}/overrides`);
    return Array.isArray(data) ? data : [];
  },

  /**
   * Set a visibility override for a menu.
   * scope='platform' → applies to all users (platform admins immune)
   * scope='org'      → applies only to that org's members
   */
  async setMenuOverride(
    menuId: string,
    dto: SetMenuOverrideDto,
  ): Promise<MenuOverrideRecord> {
    const { data } = await apiClient.post(`/menus/${menuId}/overrides`, dto);
    return data;
  },

  /**
   * Remove a visibility override — restores menu to its base isVisible state.
   */
  async removeMenuOverride(
    menuId: string,
    scope: 'platform' | 'org',
    orgId?: string,
  ): Promise<void> {
    await apiClient.delete(`/menus/${menuId}/overrides`, {
      data: { scope, orgId },
    });
  },

  // ── Org admin: catalogue & assignment ─────────────────────────────────────

  async getMenuCatalogue(orgId: string): Promise<NavigationMenu[]> {
    const { data } = await apiClient.get('/menus/catalogue', { params: { orgId } });
    return Array.isArray(data) ? data : [];
  },

  async getAvailableParents(orgId?: string): Promise<NavigationMenu[]> {
    try {
      if (orgId) {
        const catalogue = await this.getMenuCatalogue(orgId);
        return catalogue.filter(m => !m.parentId);
      }
      const response = await this.getMyMenus();
      return (response.allMenus ?? []).filter(m => !m.parentId);
    } catch {
      return [];
    }
  },

  async getSystemOrganization(): Promise<{ id: string; name: string; isSystem: boolean } | null> {
    try {
      const { data } = await apiClient.get('/orgs/system');
      return data;
    } catch {
      return null;
    }
  },

  async assignMenusToRole(
    roleId: string,
    dto: AssignMenusToRoleDto,
  ): Promise<RoleMenuAssignment[]> {
    const { data } = await apiClient.post(`/menus/roles/${roleId}/assign`, dto);
    return Array.isArray(data) ? data : [];
  },

  async toggleRoleMenu(
    roleId: string,
    dto: ToggleRoleMenuDto,
  ): Promise<RoleMenuAssignment> {
    const { data } = await apiClient.patch(`/menus/roles/${roleId}/toggle`, dto);
    return data;
  },

  async getRoleMenuAssignments(
    roleId: string,
    orgId: string,
  ): Promise<RoleMenuAssignment[]> {
    const { data } = await apiClient.get(`/menus/roles/${roleId}/assignments`, {
      params: { orgId },
    });
    return Array.isArray(data) ? data : [];
  },

  async setOrgMenuPermission(dto: {
    orgId: string;
    canCreateMenu: boolean;
  }): Promise<OrgMenuPermission> {
    const { data } = await apiClient.patch('/menus/org-permission', dto);
    return data;
  },

  async getOrgMenuPermission(orgId: string): Promise<OrgMenuPermission | null> {
    try {
      const { data } = await apiClient.get('/menus/org-permission', { params: { orgId } });
      return data;
    } catch {
      return null;
    }
  },

  /** @deprecated Use getMyMenus() */
  async getMenuTree(): Promise<NavigationMenu[]> {
    const response = await this.getMyMenus();
    return response.allMenus ?? [];
  },
};