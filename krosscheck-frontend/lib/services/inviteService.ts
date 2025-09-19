// services/inviteService.ts
import apiClient from "@/lib/api/client"

export interface InviteResponse {
  id: string
  email: string
  expiresAt: string
  token?: string // dev only
}

export const inviteService = {
  /** Invite a user to org */
  async inviteUser(orgId: string, email: string, roleId?: string): Promise<InviteResponse> {
    const { data } = await apiClient.post(`/orgs/${orgId}/invitations`, {
      email,
      roleId,
    })
    return data
  },

  /** Accept invite */
  async acceptInvite(token: string) {
    const { data } = await apiClient.post(`/orgs/invitations/accept`, { token })
    return data
  },

  /** Cancel invite */
  async cancelInvite(inviteId: string) {
    const { data } = await apiClient.post(`/orgs/invitations/${inviteId}/cancel`)
    return data
  },

  /** List org invites */
  async listInvites(orgId: string) {
    const { data } = await apiClient.get(`/orgs/${orgId}/invitations`)
    return data
  },
}
