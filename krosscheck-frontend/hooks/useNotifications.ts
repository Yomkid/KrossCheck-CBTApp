"use client"

import { useEffect, useState } from "react"
import { notificationsService, Notification } from "@/lib/services/notifications"
import { useAuth } from "@/contexts/AuthContext"

export function useNotifications() {
  const { org: activeOrg, user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) return
    fetchNotifications()
  }, [user?.id, activeOrg?.id])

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

  async function markAsRead(id: string) {
    await notificationsService.markAsRead(id)
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "READ" } : n))
    )
  }

  async function markAllAsRead() {
    if (!user) return
    await notificationsService.markAllAsRead(user.id, activeOrg?.id)
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, status: "READ", readAt: new Date().toISOString() }))
    )
  }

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
