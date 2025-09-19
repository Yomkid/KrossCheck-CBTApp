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
    return apiClient.patch(`/notifications/read/${id}`)
  },

  async archive(id: string) {
    return apiClient.patch(`/notifications/archive/${id}`)
  },

  async markAllAsRead(userId: string, orgId?: string) {
    return apiClient.patch(`/notifications/read-all/${userId}`, {
      params: { orgId },
    })
  },
}
