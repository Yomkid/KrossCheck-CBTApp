// hooks/useAuditLogs.ts
import { useEffect, useState } from "react"
import apiClient from "@/lib/api/client"

export interface AuditLog {
    id: string
    orgId?: string
    userId?: string
    action: string
    entityType: string
    entityId?: string
    metadata: Record<string, any>
    ipAddress?: string
    userAgent?: string
    createdAt: string
}

export function useAuditLogs(limit = 100) {
    const [logs, setLogs] = useState<AuditLog[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchLogs() {
            try {
                const res = await apiClient.get(`/audit-logs?limit=${limit}`)
                setLogs(res.data)
            } finally {
                setLoading(false)
            }
        }
        fetchLogs()
    }, [limit])

    return { logs, loading }
}
