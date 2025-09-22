// hooks/useActivities.ts
import { useEffect, useState } from "react"
import apiClient from "@/lib/api/client"
import { mapActivity, ActivityItem } from "@/lib/utils/activityMapper"

export function useActivities(orgId: string | undefined) {
    const [activities, setActivities] = useState<ActivityItem[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!orgId) return
        setLoading(true)

        apiClient
            // .get(`/orgs/${orgId}/activities`)
            .get(`/audit-logs`)
            .then((res) => {
                const mapped = res.data.map((event: any) => mapActivity(event))
                setActivities(mapped)
            })
            .catch((err) => {
                console.error("Failed to fetch activities:", err)
            })
            .finally(() => setLoading(false))
    }, [orgId])

    return { activities, loading }
}
