"use client"

import { useAuditLogs } from "@/hooks/useAuditLogs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function AuditLogsPage() {
    const { logs, loading } = useAuditLogs()

    return (
        <div className="space-y-4">
            <h1 className="text-2xl font-bold">Audit Logs</h1>

            {loading && <p>Loading...</p>}
            {!loading && logs.length === 0 && (
                <p className="text-gray-500">No audit logs found</p>
            )}

            <div className="grid gap-4">
                {logs.map((log) => (
                    <Card key={log.id}>
                        <CardHeader>
                            <CardTitle className="flex justify-between">
                                <span>{log.action}</span>
                                <span className="text-xs text-muted-foreground">
                                    {new Date(log.createdAt).toLocaleString()}
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p>
                                <span className="font-semibold">{log.entityType}</span>
                                {log.entityId && ` #${log.entityId}`}
                            </p>
                            {log.ipAddress && (
                                <p className="text-sm text-muted-foreground">
                                    IP: {log.ipAddress}
                                </p>
                            )}
                            {log.userAgent && (
                                <p className="text-sm text-muted-foreground truncate">
                                    UA: {log.userAgent}
                                </p>
                            )}
                            {log.metadata && Object.keys(log.metadata).length > 0 && (
                                <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-x-auto">
                                    {JSON.stringify(log.metadata, null, 2)}
                                </pre>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
