// app/(dashboard)/page.tsx
/* eslint-disable react/no-unescaped-entities */
'use client'

import { useAuth } from '@/contexts/AuthContext'
import { StatCards } from '@/components/dashboard/stat-cards'
import { RecentActivity } from '@/components/dashboard/recent-activity'
import { UpcomingExams } from '@/components/dashboard/upcoming-exams'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { AuditLogList } from "@/components/audit-logs/AuditLogList"


export default function DashboardPage() {
  // const { user, org, role } = useAuth()
  const { user, org, role } = useAuth()




  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Welcome back, {user?.firstName}!</h1>
        <p className="text-slate-600 mt-2">Here's what's happening with your exams today.</p>
        <p>Current Organization: {org?.name}</p>
        <p>Role: {role?.name}</p>
      </div>





      {/* Stats Grid */}
      <StatCards />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Quick Actions */}
          <QuickActions />

          {/* Recent Activity */}
          {/* <RecentActivity orgId={''} />
          <div className="border rounded-lg p-4">
            <h2 className="font-semibold mb-2">Recent Activity</h2>
            <AuditLogList limit={5} compact />
          </div> */}
        </div>

        {/* Right Column */}
        <div className="space-y-8">
          {/* Upcoming Exams */}
          <UpcomingExams />

          {/* Performance Chart (placeholder) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Performance Overview</h3>
            <div className="h-64 bg-slate-50 rounded-lg flex items-center justify-center">
              <p className="text-slate-500">Performance chart will be displayed here</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
