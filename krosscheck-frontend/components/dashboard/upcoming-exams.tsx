// components/dashboard/upcoming-exams.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Calendar, Clock, Users, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const upcomingExams = [
  {
    id: 1,
    title: 'Physics Final Exam',
    course: 'Physics 101',
    date: 'Tomorrow',
    time: '10:00 AM - 12:00 PM',
    students: 45,
    status: 'scheduled',
    priority: 'high'
  },
  {
    id: 2,
    title: 'Mathematics Quiz',
    course: 'Math 201',
    date: 'Dec 15, 2023',
    time: '2:00 PM - 3:00 PM',
    students: 32,
    status: 'scheduled',
    priority: 'medium'
  },
  {
    id: 3,
    title: 'Chemistry Midterm',
    course: 'Chemistry 150',
    date: 'Dec 20, 2023',
    time: '9:00 AM - 11:00 AM',
    students: 28,
    status: 'scheduled',
    priority: 'low'
  }
]

export function UpcomingExams() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Upcoming Exams</CardTitle>
        <button className="text-sm text-blue-600 hover:text-blue-700">
          View all
        </button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {upcomingExams.map((exam) => (
            <div key={exam.id} className="p-4 rounded-lg border border-slate-200 hover:border-blue-200 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-semibold text-slate-800">{exam.title}</h4>
                {exam.priority === 'high' && (
                  <AlertCircle className="h-4 w-4 text-orange-500" />
                )}
              </div>
              
              <p className="text-sm text-slate-600 mb-3">{exam.course}</p>
              
              <div className="space-y-2">
                <div className="flex items-center text-sm text-slate-600">
                  <Calendar className="h-4 w-4 mr-2 text-slate-400" />
                  <span>{exam.date}</span>
                </div>
                
                <div className="flex items-center text-sm text-slate-600">
                  <Clock className="h-4 w-4 mr-2 text-slate-400" />
                  <span>{exam.time}</span>
                </div>
                
                <div className="flex items-center text-sm text-slate-600">
                  <Users className="h-4 w-4 mr-2 text-slate-400" />
                  <span>{exam.students} students</span>
                </div>
              </div>
              
              <div className="flex space-x-2 mt-3">
                <Button variant="outline" size="sm" className="text-xs">
                  Edit
                </Button>
                <Button size="sm" className="text-xs">
                  View
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}