// hooks/useNotifications.ts
"use client"

import { useEffect, useState, useCallback } from "react"
import { unifiedNotificationsService, Notification } from "@/lib/services/notifications.service"
import { useAuth } from '@/contexts/AuthContext'

export function useNotifications() {
  const { org: activeOrg, user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)

  // 📦 Fetch existing notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const result = await unifiedNotificationsService.getNotifications({
        orgId: activeOrg?.id,
        limit: 20,
      })
      // ✅ result is { data, total, unreadCount, hasMore }
      setNotifications(result.data)
      setUnreadCount(result.unreadCount)
    } catch (err) {
      console.error('Failed to fetch notifications:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id, activeOrg?.id])

  // 🚀 Initial fetch + SSE setup
  useEffect(() => {
    if (!user?.id) return

    fetchNotifications()

    // ✅ Use the new unified SSE setup
    const cleanup = unifiedNotificationsService.setupSSE(
      user.id,
      // onNotification — add new notification to the list
      (notification: Notification) => {
        setNotifications((prev) => [notification, ...prev])
        setUnreadCount((prev) => prev + 1)
      },
      // onUnreadCount — sync unread count from server
      (count: number) => {
        setUnreadCount(count)
      }
    )

    return () => {
      cleanup()
    }
  }, [user?.id])

  // ✅ Mark as read
  // hooks/useNotifications.ts

  async function markAsRead(id: string) {
    try {
      await unifiedNotificationsService.markAsRead(id)
      setNotifications((prev) => {
        const updated = prev.map((n) =>
          n.id === id ? { ...n, status: "READ" as const, readAt: new Date().toISOString() } : n
        )
        // Count remaining unread
        const remaining = updated.filter(n => n.status === "UNREAD").length
        setUnreadCount(remaining)
        return updated
      })
    } catch (err) {
      console.error('Failed to mark as read:', err)
    }
  }

  async function archive(id: string) {
    try {
      await unifiedNotificationsService.archive(id)
      setNotifications((prev) => {
        const updated = prev.map((n) =>
          n.id === id ? { ...n, status: "ARCHIVED" as const } : n
        )
        // Count remaining unread
        const remaining = updated.filter(n => n.status === "UNREAD").length
        setUnreadCount(remaining)
        return updated
      })
    } catch (err) {
      console.error('Failed to archive:', err)
    }
  }

  async function markAllAsRead() {
    try {
      await unifiedNotificationsService.markAllAsRead(activeOrg?.id)
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, status: "READ" as const, readAt: new Date().toISOString() }))
      )
      setUnreadCount(0)
    } catch (err) {
      console.error('Failed to mark all as read:', err)
    }
  }

  return {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    archive,
  }
}