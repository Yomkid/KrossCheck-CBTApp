'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, ClipboardList, FileQuestion, BarChart3, AlertCircle, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { statsService } from '@/lib/services/stats.service'
import { useAuth } from '@/contexts/AuthContext'

interface DashboardStats {
  totalExams: number
  activeStudents: number
  totalQuestions: number
  averageScore: number
}

export function StatCards() {
  const { org: activeOrg } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchStats = async (orgId: string, showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      setError(null)
      const response = await statsService.getDashboardStats(orgId)
      setStats(response.data)
    } catch (err: any) {
      console.error('Stats fetch error:', err)
      setError(err.response?.data?.message || 'Failed to load statistics')
      setStats({ totalExams: 0, activeStudents: 0, totalQuestions: 0, averageScore: 0 })
    } finally {
      if (showLoading) setLoading(false)
      setRefreshing(false)
    }
  }

  // Auto-fetch stats whenever activeOrg changes
  useEffect(() => {
    if (activeOrg?.id) fetchStats(activeOrg.id)
    else {
      setStats(null)
      setLoading(false)
    }
  }, [activeOrg?.id])

  const handleRefresh = () => {
    if (!activeOrg?.id) return
    setRefreshing(true)
    fetchStats(activeOrg.id, false) // false: don’t show full loading animation
  }

  const statsData = [
    { label: 'Total Exams', value: stats?.totalExams || 0, icon: ClipboardList, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { label: 'Active Students', value: stats?.activeStudents || 0, icon: Users, color: 'text-green-600', bgColor: 'bg-green-50' },
    { label: 'Questions', value: stats?.totalQuestions || 0, icon: FileQuestion, color: 'text-purple-600', bgColor: 'bg-purple-50' },
    { label: 'Avg. Score', value: stats?.averageScore ? `${stats.averageScore}%` : '0%', icon: BarChart3, color: 'text-orange-600', bgColor: 'bg-orange-50' },
  ]

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex justify-between pb-2">
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end mb-2">
        <button
          onClick={handleRefresh}
          disabled={refreshing || !activeOrg?.id}
          className="flex items-center text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4 mr-1 animate-spin-slow" />
          {refreshing ? 'Refreshing...' : 'Refresh Stats'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsData.map(stat => (
          <Card key={stat.label} className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">{stat.label}</CardTitle>
              <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-800">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {error && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-2">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
            <span className="text-yellow-700">{error}</span>
          </div>
        </div>
      )}
    </div>
  )
}
