// components/dashboard/stat-cards.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, ClipboardList, FileQuestion, BarChart3 } from 'lucide-react'

const stats = [
  {
    title: 'Total Students',
    value: '1,248',
    change: '+12%',
    icon: Users,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50'
  },
  {
    title: 'Active Exams',
    value: '24',
    change: '+8%',
    icon: ClipboardList,
    color: 'text-green-600',
    bgColor: 'bg-green-50'
  },
  {
    title: 'Questions',
    value: '1,567',
    change: '+23%',
    icon: FileQuestion,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50'
  },
  {
    title: 'Avg. Score',
    value: '87%',
    change: '+5%',
    icon: BarChart3,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50'
  }
]

export function StatCards() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.title} className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              {stat.title}
            </CardTitle>
            <div className={`p-2 rounded-lg ${stat.bgColor}`}>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-800">{stat.value}</div>
            <p className="text-xs text-green-600 mt-1">{stat.change} from last month</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}