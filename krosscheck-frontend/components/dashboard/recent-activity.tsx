// components/dashboard/recent-activity.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Clock, 
  CheckCircle, 
  FileText, 
  UserPlus, 
  AlertCircle,
  TrendingUp
} from 'lucide-react'
import { cn } from '@/lib/utils'

const activities = [
  {
    id: 1,
    type: 'exam_completed',
    title: 'Final Exam completed',
    description: 'Physics 101 - Spring 2024',
    user: 'Sarah Johnson',
    time: '2 minutes ago',
    icon: CheckCircle,
    color: 'text-green-600',
    bgColor: 'bg-green-50'
  },
  {
    id: 2,
    type: 'exam_created',
    title: 'New exam created',
    description: 'Mathematics Midterm',
    user: 'You',
    time: '1 hour ago',
    icon: FileText,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50'
  },
  {
    id: 3,
    type: 'student_joined',
    title: 'New student joined',
    description: 'Welcome to the class',
    user: 'Michael Chen',
    time: '3 hours ago',
    icon: UserPlus,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50'
  },
  {
    id: 4,
    type: 'performance_alert',
    title: 'Performance alert',
    description: 'Low scores detected in Quiz 3',
    user: 'System',
    time: '5 hours ago',
    icon: AlertCircle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50'
  },
  {
    id: 5,
    type: 'trending_up',
    title: 'Performance improved',
    description: 'Class average increased by 15%',
    user: 'System',
    time: '1 day ago',
    icon: TrendingUp,
    color: 'text-green-600',
    bgColor: 'bg-green-50'
  }
]

export function RecentActivity() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Activity</CardTitle>
        <button className="text-sm text-blue-600 hover:text-blue-700">
          View all
        </button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="flex items-start space-x-3">
              <div className={cn("flex-shrink-0 p-2 rounded-lg", activity.bgColor)}>
                <activity.icon className={cn("h-4 w-4", activity.color)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">
                  {activity.title}
                </p>
                <p className="text-sm text-slate-600 truncate">
                  {activity.description}
                </p>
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