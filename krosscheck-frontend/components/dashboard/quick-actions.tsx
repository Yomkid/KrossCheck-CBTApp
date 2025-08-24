// components/dashboard/quick-actions.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, FileText, Users, Upload } from 'lucide-react'

const actions = [
  {
    title: 'Create Exam',
    description: 'Start a new assessment',
    icon: Plus,
    action: '/dashboard/exams/create',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  {
    title: 'Add Questions',
    description: 'Expand your question bank',
    icon: FileText,
    action: '/dashboard/questions/create',
    color: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  {
    title: 'Invite Students',
    description: 'Add new students to your class',
    icon: Users,
    action: '/dashboard/students/invite',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
  },
  {
    title: 'Import Data',
    description: 'Bulk import questions or results',
    icon: Upload,
    action: '/dashboard/import',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
  },
]

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map((action) => (
            <Button
              key={action.title}
              variant="outline"
              className="h-auto p-4 flex flex-col items-center justify-center space-y-2 hover:shadow-md transition-all"
              asChild
            >
              <a href={action.action}>
                <div className={`p-3 rounded-full ${action.bgColor}`}>
                  <action.icon className={`h-6 w-6 ${action.color}`} />
                </div>
                <span className="font-semibold text-slate-800">{action.title}</span>
                <span className="text-sm text-slate-600 text-center">{action.description}</span>
              </a>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
