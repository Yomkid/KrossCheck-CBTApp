"use client"

import { useNotifications } from "@/hooks/useNotifications"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCheck, Archive } from "lucide-react"

export default function NotificationsPage() {
    const { notifications, loading, markAsRead, markAllAsRead, archive } =
        useNotifications()

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Notifications</h1>
                {notifications.some((n) => n.status === "UNREAD") && (
                    <Button size="sm" onClick={markAllAsRead}>
                        Mark all as read
                    </Button>
                )}
            </div>

            

            {loading && <p>Loading...</p>}

            {!loading && notifications.length === 0 && (
                <p className="text-gray-500">No notifications found</p>
            )}

            <div className="grid gap-4">
                {notifications.map((n) => (
                    <Card key={n.id} className={n.status === "UNREAD" ? "border-blue-500" : ""}>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>{n.title}</CardTitle>
                            <div className="flex gap-2">
                                {n.status === "UNREAD" && (
                                    <Button size="icon" variant="ghost" onClick={() => markAsRead(n.id)}>
                                        <CheckCheck className="h-4 w-4 text-green-500" />
                                    </Button>
                                )}
                                <Button size="icon" variant="ghost" onClick={() => archive(n.id)}>
                                    <Archive className="h-4 w-4 text-gray-500" />
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p>{n.message}</p>
                            <p className="text-xs text-muted-foreground mt-2">
                                {new Date(n.createdAt).toLocaleString()}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
