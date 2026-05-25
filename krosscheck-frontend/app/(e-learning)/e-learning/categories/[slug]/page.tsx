// app/categories/[slug]/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { courseCategoriesService, CourseCategory, CourseCategoryCourse } from '@/lib/services/course-categories.service'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Star, Users, Clock, BookOpen, Filter,
  ChevronRight, Search,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import Link from 'next/link'

export default function PublicCategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const [category, setCategory] = useState<CourseCategory | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchCategory = async () => {
      setLoading(true)
      try {
        const data = await courseCategoriesService.getBySlug(slug)
        setCategory(data)
      } catch (err: any) {
        setError(err.message || 'Category not found')
      } finally {
        setLoading(false)
      }
    }
    if (slug) fetchCategory()
  }, [slug])

  const courses = category?.courses || []

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-blue-600">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/categories" className="hover:text-blue-600">Categories</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-gray-900 font-medium">
              {loading ? <Skeleton className="h-4 w-24 inline-block" /> : category?.name}
            </span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Category Header */}
        <div className="mb-8">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-5 w-96" />
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-bold text-gray-900">{category?.name}</h1>
              {category?.description && (
                <p className="text-gray-600 mt-2">{category.description}</p>
              )}
              <p className="text-sm text-gray-500 mt-1">
                {courses.length} course{courses.length !== 1 ? 's' : ''} available
              </p>
            </>
          )}
        </div>

        {/* Course Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-xl" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <BookOpen className="h-16 w-16 mx-auto mb-4 text-gray-300" />
            <h2 className="text-xl font-medium">No courses in this category yet</h2>
            <p className="mt-2">Check back later for new courses</p>
            <Link href="/courses">
              <Button className="mt-4 bg-blue-600 hover:bg-blue-700">Browse All Courses</Button>
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <Link key={course.id} href={`/course/${course.slug}`}>
                <Card className="hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden h-full">
                  <div className="aspect-video bg-gray-100 relative">
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen className="h-12 w-12 text-gray-300" />
                      </div>
                    )}
                    {course.level && (
                      <Badge className="absolute top-2 left-2 bg-white/90 text-gray-900 text-xs">
                        {course.level}
                      </Badge>
                    )}
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2">{course.title}</h3>
                    <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
                      {course.averageRating && (
                        <span className="flex items-center gap-1 text-yellow-600 font-medium">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          {course.averageRating.toFixed(1)}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {course.totalStudents}
                      </span>
                    </div>
                    {course.price !== undefined && (
                      <p className="font-bold text-lg text-gray-900">
                        {course.price === 0 ? 'Free' : `₦${course.price.toLocaleString()}`}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}