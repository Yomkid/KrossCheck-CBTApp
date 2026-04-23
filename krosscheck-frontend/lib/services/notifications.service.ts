// lib/services/unified-notifications.service.ts
import apiClient from '@/lib/api/client';

export interface Notification {
  id: string;
  userId: string;
  orgId?: string;
  type: string;
  channel: 'IN_APP' | 'EMAIL';
  title: string;
  message: string;
  status: 'UNREAD' | 'READ' | 'ARCHIVED';
  meta?: any;
  createdAt: string;
  readAt?: string;
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  emailDigest: string;
  emailOnCourseUpdate: boolean;
  emailOnMention: boolean;
  emailOnReply: boolean;
  emailOnAnnouncement: boolean;
  inAppNotifications: boolean;
}

export const unifiedNotificationsService = {
  // Get user notifications
  async getNotifications(params?: {
    orgId?: string;
    status?: string;
    type?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ data: Notification[]; total: number; unreadCount: number; hasMore: boolean }> {
    const res = await apiClient.get('/unified-notifications', { params });
    return res.data;
  },

  // Mark as read
  async markAsRead(notificationId: string): Promise<void> {
    await apiClient.patch(`/unified-notifications/${notificationId}/read`);
  },

  // Mark all as read
  async markAllAsRead(orgId?: string): Promise<void> {
    await apiClient.patch('/unified-notifications/read-all', {}, { params: { orgId } });
  },

  // Archive notification
  async archive(notificationId: string): Promise<void> {
    await apiClient.patch(`/unified-notifications/${notificationId}/archive`);
  },

  // Get preferences
  async getPreferences(orgId?: string): Promise<NotificationPreferences> {
    const res = await apiClient.get('/unified-notifications/preferences', { params: { orgId } });
    return res.data;
  },

  // Update preferences
  async updatePreferences(orgId: string, data: Partial<NotificationPreferences>): Promise<void> {
    await apiClient.patch('/unified-notifications/preferences', data, { params: { orgId } });
  },

  // Send to organization
  async sendToOrganization(orgId: string, data: {
    type: string;
    title: string;
    message: string;
    channel?: string;
    meta?: any;
  }): Promise<void> {
    await apiClient.post(`/unified-notifications/org/${orgId}/send`, data);
  },

  // Send to all users
  async sendToAllUsers(data: {
    type: string;
    title: string;
    message: string;
    channel?: string;
    meta?: any;
  }): Promise<void> {
    await apiClient.post('/unified-notifications/global/send', data);
  },

  // Send bulk to specific users
  async sendBulk(data: {
    userIds: string[];
    type: string;
    title: string;
    message: string;
    channel?: string;
    meta?: any;
  }): Promise<void> {
    await apiClient.post('/unified-notifications/bulk/send', data);
  },

  // Setup SSE connection for real-time notifications
  setupSSE(userId: string, onNotification: (notification: Notification) => void, onUnreadCount: (count: number) => void) {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    const eventSource = new EventSource(`${baseUrl}/unified-notifications/stream`, {
      withCredentials: true,
    });

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'notification') {
          onNotification(data.data);
        } else if (data.type === 'unread_count') {
          onUnreadCount(data.count);
        }
      } catch (e) {
        console.error('Failed to parse SSE message:', e);
      }
    };

    eventSource.onerror = (error) => {
      console.error('SSE error:', error);
      eventSource.close();
    };

    return () => eventSource.close();
  },
};