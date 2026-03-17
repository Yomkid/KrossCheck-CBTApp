"use client"

import { useEffect, useState } from "react"
import { notificationsService, Notification } from "@/lib/services/notifications"
import { useAuth } from '@/contexts/AuthContext';


export function useNotifications() {
  const { org: activeOrg, user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)

  // 🚀 Initial fetch + SSE setup
  useEffect(() => {
    if (!user) return

    fetchNotifications()

    // 🔗 connect using the service
    const eventSource = notificationsService.stream(user.id)

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        setNotifications((prev) => [data, ...prev])
      } catch (e) {
        console.error("SSE parse error:", e)
      }
    }


    eventSource.onerror = (err) => {
      console.error("SSE error:", err)
      eventSource.close()
    }

    return () => {
      eventSource.close()
    }
  }, [user?.id, activeOrg?.id])

  // 📦 Fetch existing notifications
  async function fetchNotifications() {
    if (!user) return
    setLoading(true)
    try {
      const data = await notificationsService.getUserNotifications(
        user.id,
        activeOrg?.id
      )
      setNotifications(data)
    } finally {
      setLoading(false)
    }
  }

  // ✅ Mark as read
  async function markAsRead(id: string) {
    await notificationsService.markAsRead(id)
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "READ", readAt: new Date().toISOString() } : n))
    )
  }

  // ✅ Mark all as read
  async function markAllAsRead() {
    if (!user) return
    await notificationsService.markAllAsRead(user.id, activeOrg?.id)
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, status: "READ", readAt: new Date().toISOString() }))
    )
  }

  // 📦 Archive
  async function archive(id: string) {
    await notificationsService.archive(id)
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "ARCHIVED" } : n))
    )
  }

  return {
    notifications,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    archive,
  }
}
