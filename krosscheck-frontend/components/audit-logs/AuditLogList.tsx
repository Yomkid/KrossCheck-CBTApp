"use client"

import { useAuditLogs } from "@/hooks/useAuditLogs"

interface Props {
    limit?: number
    compact?: boolean
}

export function AuditLogList({ limit = 10, compact = false }: Props) {
    const { logs, loading } = useAuditLogs(limit)

    if (loading) return <p>Loading logs...</p>
    if (logs.length === 0) return <p className="text-gray-500">No logs yet</p>

    return (
        <ul className="divide-y divide-gray-200">
            {logs.map((log) => (
                <li key={log.id} className="py-2">
                    <div className="flex justify-between items-center">
                        <span className="font-medium">{log.action}</span>
                        <span className="text-xs text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                        </span>
                    </div>
                    {!compact && (
                        <div className="text-sm text-gray-600">
                            <span>{log.entityType}</span>
                            {log.entityId && <span> #{log.entityId}</span>}
                            {log.ipAddress && <span> · IP: {log.ipAddress}</span>}
                        </div>
                    )}
                </li>
            ))}
        </ul>
    )
}
