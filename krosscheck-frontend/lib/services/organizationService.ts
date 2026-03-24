// src/services/organizationService.ts
import apiClient from "@/lib/api/client"

export interface Organization {
  id: string
  name: string
  slug: string
  description?: string
}

export interface UserOrg {
  membershipId: string
  org: Organization
  role: { id: string; name: string }
  isDefault: boolean
  status: string
  joinedAt: string
}

export const organizationService = {
  async listUserOrgs(): Promise<UserOrg[]> {
    const { data } = await apiClient.get("/orgs")
    return data
  },

  async createOrg(payload: { name: string; slug?: string; description?: string }): Promise<Organization> {
    const { data } = await apiClient.post("/orgs", payload)
    return data
  },

  // async switchOrg(orgId: string) {
  //   const { data } = await apiClient.patch(`/orgs/${orgId}/switch`)
  //   return data
  // },

  async getMyOrg() {
    const { data } = await apiClient.get("/orgs/me")
    return data
  },

  async getRoles(orgId: string) {
    const { data } = await apiClient.get(`/orgs/${orgId}/roles`)
    return data
  },

  async getStats(orgId: string) {
    const { data } = await apiClient.get(`/orgs/${orgId}/stats`)
    return data
  },
}
