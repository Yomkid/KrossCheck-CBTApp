"use client"

import { Bell, CheckCheck, Archive } from "lucide-react"
import { useNotifications } from "@/hooks/useNotifications"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"

export default function NotificationBell() {
    const { notifications, loading, markAsRead, markAllAsRead, archive } =
        useNotifications()

    const unreadCount = notifications.filter((n) => n.status === "UNREAD").length

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-80 max-h-96 overflow-y-auto">
                <div className="flex items-center justify-between px-2 py-1">
                    <p className="font-medium">Notifications</p>
                    {unreadCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs"
                            onClick={markAllAsRead}
                        >
                            Mark all as read
                        </Button>
                    )}
                </div>
                <DropdownMenuSeparator />
                {loading && <p className="p-2 text-sm text-muted-foreground">Loading...</p>}
                {!loading && notifications.length === 0 && (
                    <p className="p-2 text-sm text-muted-foreground">No notifications</p>
                )}
                {notifications.map((n) => (
                    <DropdownMenuItem key={n.id} className="flex flex-col gap-1 items-start">
                        <div className="flex w-full justify-between">
                            <p className="font-medium">{n.title}</p>
                            {n.status === "UNREAD" && (
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => markAsRead(n.id)}
                                >
                                    <CheckCheck className="h-4 w-4 text-green-500" />
                                </Button>
                            )}
                            <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => archive(n.id)}
                            >
                                <Archive className="h-4 w-4 text-gray-500" />
                            </Button>
                        </div>
                        <p className="text-sm text-muted-foreground">{n.message}</p>
                        <span className="text-xs text-gray-400">
                            {new Date(n.createdAt).toLocaleString()}
                        </span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
