import { geistSans } from "@/app/fonts";
// app/(e-learning)/e-learning/courses/page.tsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseLevel } from '@/lib/services/courses.service'
import { enrollmentsService, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { CourseCard } from '@/components/elearning/CourseCard'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Search, BookOpen, Filter, X, RefreshCw,
  GraduationCap, ChevronLeft, ChevronRight,
  Grid3X3, List, SlidersHorizontal
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ─── Page Component ──────────────────────────────────────────────────────────
export default function CoursesPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [courses, setCourses] = useState<Course[]>([])
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  // Filters
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('')
  const [priceFilter, setPriceFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [page, setPage] = useState(1)
  const pageSize = 12
  const [total, setTotal] = useState(0)

  // Scroll-aware header
  const [isScrolled, setIsScrolled] = useState(false)
  const headerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 80)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // ── Fetch Data ────────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      let allCourses: Course[] = []
      let totalCount = 0

      if (activeOrg?.id) {
        // User has an organization — show org courses + public marketplace
        const [orgCoursesData, publicCoursesData] = await Promise.all([
          coursesService.list(activeOrg.id, {
            search: search || undefined,
            level: level || undefined,
            page,
            limit: pageSize,
          }),
          coursesService.listPublicCourses({
            search: search || undefined,
            level: level || undefined,
            page,
            limit: pageSize,
          }),
        ])

        const orgCourses = orgCoursesData.data ?? []
        const publicCourses = publicCoursesData.data ?? []

        // Deduplicate
        const coursesMap = new Map()
        orgCourses.forEach(c => coursesMap.set(c.id, c))
        publicCourses.forEach(c => { if (!coursesMap.has(c.id)) coursesMap.set(c.id, c) })

        allCourses = Array.from(coursesMap.values())
        totalCount = (orgCoursesData.meta?.total || 0) + (publicCoursesData.meta?.total || 0)

        // Fetch enrollments
        const myEnrollments = await enrollmentsService.getMyEnrollments(activeOrg.id)
        const enrolled = new Set<string>(
          (Array.isArray(myEnrollments) ? myEnrollments : [])
            .filter((e: any) => e.status === EnrollmentStatus.ACTIVE || e.status === EnrollmentStatus.COMPLETED)
            .map((e: any) => e.courseId)
        )
        setEnrolledIds(enrolled)
      } else {
        // No org — public only
        const publicCoursesData = await coursesService.listPublicCourses({
          search: search || undefined,
          level: level || undefined,
          page,
          limit: pageSize,
        })
        allCourses = publicCoursesData.data ?? []
        totalCount = publicCoursesData.meta?.total ?? 0
        setEnrolledIds(new Set())
      }

      // Apply price filter
      let filtered = allCourses
      if (priceFilter === 'free') filtered = allCourses.filter(c => !c.price || c.price === 0)
      if (priceFilter === 'paid') filtered = allCourses.filter(c => c.price && c.price > 0)

      setCourses(filtered)
      setTotal(priceFilter ? filtered.length : totalCount)
    } catch (err: any) {
      console.error('Fetch error:', err)
      setError(err.response?.data?.message || err.message || 'Failed to load courses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [activeOrg?.id, search, level, priceFilter, page, retryCount])

  const totalPages = Math.ceil(total / pageSize) || 1
  const activeFilterCount = [level, priceFilter].filter(Boolean).length

  return (
    <div className="min-h-screen bg-white">
      {/* ─── Sticky Header with Scroll Effect ─── */}
      <div
        ref={headerRef}
        className={`sticky top-0 z-40 bg-white transition-all duration-300 ${
          isScrolled ? 'shadow-[0_3px_10px_rgba(0,0,0,0.1)]' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo (visible on scroll) */}
            <Link
              href="/"
              className={`items-center gap-2 transition-all duration-300 ${
                isScrolled ? 'flex opacity-100' : 'hidden opacity-0'
              }`}
            >
              <GraduationCap className="w-6 h-6 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">
                Learn<span className="text-blue-600">X</span>a
              </span>
            </Link>

            {/* Center: Title */}
            <div className={`flex-1 text-center transition-all duration-300 ${
              isScrolled ? '' : 'pt-4'
            }`}>
              <h2 className={`font-bold text-gray-900 relative inline-block ${
                isScrolled ? 'text-lg' : 'text-2xl'
              }`}>
                {activeOrg?.id ? 'Course Catalogue' : 'Available Courses'}
                <span className={`block bg-blue-600 mx-auto mt-2 transition-all duration-300 ${
                  isScrolled ? 'w-16 h-0.5 opacity-0' : 'w-[200px] h-[3px] opacity-100'
                }`} />
              </h2>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <Link href="/dashboard/elearning/my-learning">
                <Button variant="outline" size="sm" className="hidden sm:flex gap-2">
                  <BookOpen className="h-4 w-4" /> My Learning
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search + Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search courses by title, description..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="pl-10 h-11"
            />
          </div>

          {/* Desktop Filters */}
          <div className="hidden sm:flex items-center gap-2">
            <Select value={level} onValueChange={v => { setLevel(v); setPage(1) }}>
              <SelectTrigger className="w-36 h-11">
                <SelectValue placeholder="All levels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All levels</SelectItem>
                <SelectItem value="BEGINNER">Beginner</SelectItem>
                <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                <SelectItem value="ADVANCED">Advanced</SelectItem>
                <SelectItem value="EXPERT">Expert</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priceFilter} onValueChange={v => { setPriceFilter(v); setPage(1) }}>
              <SelectTrigger className="w-32 h-11">
                <SelectValue placeholder="Any price" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any price</SelectItem>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
              </SelectContent>
            </Select>

            {/* View toggle */}
            <div className="flex bg-gray-100 rounded-lg p-0.5 ml-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                title="Grid view"
              >
                <Grid3X3 size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                title="List view"
              >
                <List size={16} />
              </button>
            </div>

            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setLevel(''); setPriceFilter(''); setPage(1) }}
                className="h-11"
              >
                <X className="h-4 w-4 mr-1" /> Clear
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={() => setRetryCount(c => c + 1)} className="h-11">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {/* Mobile Filter Toggle */}
          <div className="flex sm:hidden items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="flex-1 h-11"
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filters
              {activeFilterCount > 0 && (
                <Badge className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500'}`}
              >
                <Grid3X3 size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500'}`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Filters Panel */}
        {showFilters && (
          <div className="sm:hidden bg-gray-50 p-4 rounded-xl border mb-6 space-y-3 animate-in slide-in-from-top-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Filters</p>
              <Button variant="ghost" size="sm" onClick={() => setShowFilters(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Select value={level} onValueChange={v => { setLevel(v); setPage(1) }}>
              <SelectTrigger><SelectValue placeholder="All levels" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All levels</SelectItem>
                <SelectItem value="BEGINNER">Beginner</SelectItem>
                <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                <SelectItem value="ADVANCED">Advanced</SelectItem>
                <SelectItem value="EXPERT">Expert</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priceFilter} onValueChange={v => { setPriceFilter(v); setPage(1) }}>
              <SelectTrigger><SelectValue placeholder="Any price" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any price</SelectItem>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2 pt-1">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setLevel(''); setPriceFilter(''); setShowFilters(false) }}
              >
                Clear
              </Button>
              <Button className="flex-1 bg-blue-600" onClick={() => setShowFilters(false)}>
                Apply
              </Button>
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-2 flex-wrap mb-4">
            <span className="text-xs text-gray-500">Active:</span>
            {level && (
              <Badge variant="outline" className="text-xs cursor-pointer hover:bg-red-50 gap-1" onClick={() => setLevel('')}>
                {level.toLowerCase()} <X className="h-3 w-3" />
              </Badge>
            )}
            {priceFilter && (
              <Badge variant="outline" className="text-xs cursor-pointer hover:bg-red-50 gap-1" onClick={() => setPriceFilter('')}>
                {priceFilter} <X className="h-3 w-3" />
              </Badge>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className={viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
            : 'space-y-4'
          }>
            {[...Array(8)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className={viewMode === 'grid' ? 'h-44 rounded-xl' : 'h-24 rounded-lg'} />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
            <p className="text-red-700 font-medium mb-4">{error}</p>
            <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
              <RefreshCw className="h-4 w-4 mr-2" /> Try Again
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && courses.length === 0 && (
          <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
            <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="font-semibold text-gray-600">No courses found</p>
            <p className="text-sm text-gray-400 mt-1">
              {search || activeFilterCount > 0
                ? 'Try adjusting your search or filters'
                : 'No published courses are available yet'}
            </p>
            {(search || activeFilterCount > 0) && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => { setSearch(''); setLevel(''); setPriceFilter(''); setPage(1) }}
              >
                Clear all filters
              </Button>
            )}
          </div>
        )}

        {/* Course Grid / List */}
        {!loading && !error && courses.length > 0 && (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {courses.map(course => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    variant="grid"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {courses.map(course => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    variant="list"
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-6 mt-6 border-t">
                <p className="text-sm text-gray-500">
                  Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total} courses
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Next <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}