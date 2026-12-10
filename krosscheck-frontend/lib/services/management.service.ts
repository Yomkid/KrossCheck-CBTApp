import apiClient from '@/lib/api/client'

export interface ManagementContext {
  scope: 'platform' | 'organization'
  organization: {
    id: string
    name: string
    slug: string
    isSystem: boolean
  }
  membership: {
    roleId: string
    roleName: string
  }
  access: {
    canAccessManagement: boolean
    isSystemAdmin: boolean
    sections: Record<string, boolean>
    permissions: string[]
  }
}

export const managementService = {
  async getContext(): Promise<ManagementContext> {
    const response = await apiClient.get('/management/context')
    return (response.data?.data ?? response.data) as ManagementContext
  },
}
