// src/lib/services/memberships.service.ts
import apiClient from '@/lib/api/client'

export interface Member {
  id: string
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
  }
  role: {
    id: string
    name: string
  }
}

export const membershipsService = {
  async list(orgId: string): Promise<Member[]> {
    const { data } = await apiClient.get(`/orgs/${orgId}/members`)
    return data
  },

  async changeRole(orgId: string, memberId: string, roleId: string) {
    const { data } = await apiClient.patch(
      `/orgs/${orgId}/members/${memberId}/role`,
      { roleId }
    )
    return data
  },

  async remove(orgId: string, memberId: string) {
    const { data } = await apiClient.delete(`/orgs/${orgId}/members/${memberId}`)
    return data
  },

  async leave(orgId: string) {
    const { data } = await apiClient.post(`/orgs/${orgId}/members/leave`)
    return data
  }
}
