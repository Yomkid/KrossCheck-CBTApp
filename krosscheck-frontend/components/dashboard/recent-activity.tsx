"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useActivities } from "@/hooks/useActivities"

export function RecentActivity({ orgId }: { orgId: string }) {
  const { activities, loading } = useActivities(orgId)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Activity</CardTitle>
        <button className="text-sm text-blue-600 hover:text-blue-700">View all</button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {loading && <p className="text-sm text-slate-500">Loading...</p>}

          {!loading && activities.length === 0 && (
            <p className="text-sm text-slate-500">No recent activity yet</p>
          )}

          {activities.map((activity) => (
            <div key={activity.id} className="flex items-start space-x-3">
              <div className={cn("flex-shrink-0 p-2 rounded-lg", activity.bgColor)}>
                <activity.icon className={cn("h-4 w-4", activity.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{activity.title}</p>
                <p className="text-sm text-slate-600 truncate">{activity.description}</p>
                <div className="flex items-center mt-1">
                  <span className="text-xs text-slate-500">{activity.user}</span>
                  <span className="mx-2 text-slate-300">•</span>
                  <span className="text-xs text-slate-500">{activity.time}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
