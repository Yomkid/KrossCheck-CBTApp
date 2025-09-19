// src/lib/services/permissions.service.ts
import apiClient from '@/lib/api/client';

export interface Permission {
  id: string;
  name: string;
  description?: string | null;
  orgId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePermissionDto {
  name: string;
  description?: string;
}

export interface UpdatePermissionDto {
  description?: string;
}

export const permissionService = {
  // GET /orgs/:orgId/permissions?includeSystem=true
  async list(orgId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/permissions?includeSystem=true`);
    return res.data; // { system: [], org: [] }
  },

  // POST /orgs/:orgId/permissions
  async create(orgId: string, dto: CreatePermissionDto) {
    const res = await apiClient.post(`/orgs/${orgId}/permissions`, dto);
    return res.data as Permission;
  },

  // PATCH /orgs/:orgId/permissions/:permissionId
  async update(orgId: string, permissionId: string, dto: UpdatePermissionDto) {
    const res = await apiClient.patch(`/orgs/${orgId}/permissions/${permissionId}`, dto);
    return res.data as Permission;
  },

  // DELETE /orgs/:orgId/permissions/:permissionId
  async remove(orgId: string, permissionId: string) {
    await apiClient.delete(`/orgs/${orgId}/permissions/${permissionId}`);
  },

  // GET /orgs/:orgId/roles/:roleId/permissions
  async listRolePermissions(orgId: string, roleId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/roles/${roleId}/permissions`);
    return res.data as Permission[]; // array of permission objects
  },

  // POST /orgs/:orgId/roles/:roleId/permissions { permissionId }
  async assignPermission(orgId: string, roleId: string, permissionId: string) {
    const res = await apiClient.post(`/orgs/${orgId}/roles/${roleId}/permissions`, { permissionId });
    return res.data;
  },

  // DELETE /orgs/:orgId/roles/:roleId/permissions/:permissionId
  async removePermissionFromRole(orgId: string, roleId: string, permissionId: string) {
    const res = await apiClient.delete(`/orgs/${orgId}/roles/${roleId}/permissions/${permissionId}`);
    return res.data;
  },
};
