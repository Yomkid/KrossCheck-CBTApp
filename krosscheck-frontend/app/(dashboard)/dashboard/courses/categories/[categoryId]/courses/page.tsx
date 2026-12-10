// app/dashboard/categories/[categoryId]/courses/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { courseCategoriesService, CourseCategory, CourseCategoryCourse } from '@/lib/services/course-categories.service'
import { coursesService, Course, CourseFilterDto } from '@/lib/services/courses.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import {
  ArrowLeft, Search, Plus, X, BookOpen,
  Star, Users, Clock,
} from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog'

export default function CategoryCoursesPage() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [category, setCategory] = useState<CourseCategory | null>(null)
  const [courses, setCourses] = useState<CourseCategoryCourse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [availableCourses, setAvailableCourses] = useState<Course[]>([])
  const [addingCourseId, setAddingCourseId] = useState<string | null>(null)

  const fetchCategoryAndCourses = async () => {
    if (!activeOrg?.id || !categoryId) return
    setLoading(true)
    try {
      const cat = await courseCategoriesService.getOne(categoryId, activeOrg.id)
      setCategory(cat)
      setCourses(cat.courses || [])
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const fetchAvailableCourses = async () => {
    if (!activeOrg?.id) return
    try {
      const { data } = await coursesService.list(activeOrg.id, {
        search: search || undefined,
        limit: 50,
      })
      // Filter out already assigned courses
      const assignedIds = new Set(courses.map(c => c.id))
      setAvailableCourses(data.filter(c => !assignedIds.has(c.id)))
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    }
  }

  useEffect(() => {
    fetchCategoryAndCourses()
  }, [categoryId, activeOrg?.id])

  useEffect(() => {
    if (addDialogOpen) fetchAvailableCourses()
  }, [addDialogOpen, search])

  const handleAddCourse = async (courseId: string) => {
    if (!activeOrg?.id || !categoryId) return
    setAddingCourseId(courseId)
    try {
      await courseCategoriesService.assignCourses(categoryId, activeOrg.id, [courseId])
      toast({ title: 'Course added to category' })
      fetchCategoryAndCourses()
      setAvailableCourses(prev => prev.filter(c => c.id !== courseId))
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    } finally {
      setAddingCourseId(null)
    }
  }

  const handleRemoveCourse = async (courseId: string) => {
    if (!activeOrg?.id || !categoryId) return
    try {
      await courseCategoriesService.removeCourse(categoryId, activeOrg.id, courseId)
      toast({ title: 'Course removed from category' })
      setCourses(prev => prev.filter(c => c.id !== courseId))
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Back + Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/categories">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {loading ? <Skeleton className="h-8 w-48" /> : category?.name}
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage courses in this category</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">{courses.length} course{courses.length !== 1 ? 's' : ''}</p>
        <Button onClick={() => setAddDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" /> Add Courses
        </Button>
      </div>

      {/* Course List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <BookOpen className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p className="font-medium">No courses in this category</p>
            <p className="text-sm mt-1">Add courses using the button above</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {courses.map((course) => (
            <Card key={course.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt="" className="h-16 w-24 object-cover rounded shrink-0" />
                ) : (
                  <div className="h-16 w-24 bg-blue-50 rounded flex items-center justify-center shrink-0">
                    <BookOpen className="h-6 w-6 text-blue-300" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{course.title}</h3>
                  <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                    {course.averageRating && (
                      <span className="flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                        {course.averageRating.toFixed(1)}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {course.totalStudents}
                    </span>
                    <Badge variant="outline" className="text-xs">{course.status}</Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  onClick={() => handleRemoveCourse(course.id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Course Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Courses to {category?.name}</DialogTitle>
          </DialogHeader>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          {availableCourses.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No available courses found</p>
          ) : (
            <div className="space-y-2">
              {availableCourses.slice(0, 20).map((course) => (
                <div key={course.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{course.title}</p>
                    <p className="text-xs text-gray-500">{course.status}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleAddCourse(course.id)}
                    disabled={addingCourseId === course.id}
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add
                  </Button>
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}