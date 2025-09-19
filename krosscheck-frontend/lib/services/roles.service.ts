import apiClient from "@/lib/api/client"

export interface Role {
  id: string
  name: string
  description?: string
  createdAt: string
}

export const roleService = {
  async list(orgId: string): Promise<Role[]> {
    const res = await apiClient.get(`/orgs/${orgId}/roles`)
    return res.data
  },
  async create(orgId: string, data: Partial<Role>): Promise<Role> {
    const res = await apiClient.post(`/orgs/${orgId}/roles`, data)
    return res.data
  },
  async update(orgId: string, roleId: string, data: Partial<Role>): Promise<Role> {
    const res = await apiClient.patch(`/orgs/${orgId}/roles/${roleId}`, data)
    return res.data
  },
  async remove(orgId: string, roleId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/roles/${roleId}`)
  }
}
