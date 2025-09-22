// lib/activityMapper.ts
import {
    CheckCircle,
    FileText,
    UserPlus,
    AlertCircle,
    TrendingUp,
    Circle,
} from "lucide-react"

export interface ActivityItem {
    id: string
    type: string
    title: string
    description: string
    user: string
    time: string
    icon: any
    color: string
    bgColor: string
}

const actionMap: Record<
    string,
    { icon: any; color: string; bgColor: string }
> = {
    ATTEMPT_COMPLETED: {
        icon: CheckCircle,
        color: "text-green-600",
        bgColor: "bg-green-50",
    },
    EXAM_CREATED: {
        icon: FileText,
        color: "text-blue-600",
        bgColor: "bg-blue-50",
    },
    USER_INVITED: {
        icon: UserPlus,
        color: "text-purple-600",
        bgColor: "bg-purple-50",
    },
    ALERT_TRIGGERED: {
        icon: AlertCircle,
        color: "text-orange-600",
        bgColor: "bg-orange-50",
    },
    PERFORMANCE_IMPROVED: {
        icon: TrendingUp,
        color: "text-green-600",
        bgColor: "bg-green-50",
    },
}

export function mapActivity(event: any): ActivityItem {
    const mapping =
        actionMap[event.action] || {
            icon: Circle,
            color: "text-slate-600",
            bgColor: "bg-slate-100",
        }

    return {
        id: event.id,
        type: event.action,
        title: event.action.replace(/_/g, " "), // ATTEMPT_COMPLETED → Attempt Completed
        description: event.entityType,
        user: event.userId ?? "System",
        time: new Date(event.createdAt).toLocaleString(),
        ...mapping,
    }
}
