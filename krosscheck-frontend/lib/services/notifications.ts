import apiClient from "@/lib/api/client"

export interface Notification {
  id: string
  userId: string
  orgId?: string | null
  type: string
  title: string
  message: string
  status: "UNREAD" | "READ" | "ARCHIVED"
  createdAt: string
  readAt?: string | null
  meta?: Record<string, any>
}

export const notificationsService = {
  async getUserNotifications(userId: string, orgId?: string) {
    const { data } = await apiClient.get<Notification[]>(
      `/notifications/${userId}`,
      { params: { orgId } }
    )
    return data
  },

  async markAsRead(id: string) {
    return apiClient.patch(`/notifications/${id}/read`)
  },

  async archive(id: string) {
    return apiClient.patch(`/notifications/${id}/archive`)
  },

  async markAllAsRead(userId: string, orgId?: string) {
    return apiClient.patch(`/notifications/${userId}/read-all`, null, {
      params: { orgId },
    })
  },

  // 🔗 SSE stream (don’t use axios)
  stream: (userId: string) => {
    const base = apiClient.defaults.baseURL
    return new EventSource(`${base}/notifications/stream/${userId}`, {
      withCredentials: true,
    })
  },
}
