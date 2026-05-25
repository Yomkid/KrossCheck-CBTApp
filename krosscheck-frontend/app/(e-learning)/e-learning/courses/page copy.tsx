'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseLevel, CourseStatus } from '@/lib/services/courses.service'
import { enrollmentsService, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Search, BookOpen, Clock, Users, Star,
    RefreshCw, Filter, X, Lock, CheckCircle,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import { Navbar } from '@/components/landing/Navbar'

// ── Helpers ────────────────────────────────────────────────────────────────

function formatDuration(minutes?: number) {
    if (!minutes) return null
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h === 0) return `${m}m`
    return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function formatPrice(price?: number) {
    if (!price || price === 0) return 'Free'
    return `₦${Number(price).toLocaleString()}`
}

function getLevelColor(level?: CourseLevel) {
    const map: Record<string, string> = {
        BEGINNER: 'bg-blue-50 text-blue-700',
        INTERMEDIATE: 'bg-purple-50 text-purple-700',
        ADVANCED: 'bg-orange-50 text-orange-700',
        EXPERT: 'bg-red-50 text-red-700',
    }
    return map[level ?? ''] ?? 'bg-gray-100 text-gray-600'
}

// ── Course Card ────────────────────────────────────────────────────────────

function CourseCard({
    course,
    isEnrolled,
    myOrgId,
}: {
    course: Course
    isEnrolled: boolean
    myOrgId?: string
}) {
    const isMemberOrg = course.orgId === myOrgId

    return (
        <Link href={`/e-learning/courses/${course.slug}`}>
            <Card className="border shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden group cursor-pointer h-full">
                {/* Thumbnail */}
                <div className="relative h-44 bg-gradient-to-br from-blue-100 to-indigo-50 overflow-hidden">
                    {course.thumbnail ? (
                        <img
                            src={course.thumbnail}
                            alt={course.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="h-12 w-12 text-blue-200" />
                        </div>
                    )}

                    {/* Overlays */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                    {/* Badges top-left */}
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                        {course.isFeatured && (
                            <Badge className="text-xs bg-yellow-400 text-yellow-900 border-0">
                                ⭐ Featured
                            </Badge>
                        )}
                        {isMemberOrg && (
                            <Badge variant="outline" className="text-xs bg-white/90 text-gray-700">
                                Your Org
                            </Badge>
                        )}
                    </div>

                    {/* Badge top-right */}
                    <div className="absolute top-2 right-2">
                        {isEnrolled ? (
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                                <CheckCircle className="h-3 w-3 mr-1" /> Enrolled
                            </Badge>
                        ) : course.isPrivate ? (
                            <Badge variant="outline" className="text-xs bg-gray-50 text-gray-600">
                                <Lock className="h-3 w-3 mr-1" /> Private
                            </Badge>
                        ) : null}
                    </div>

                    {/* Price bottom-right */}
                    <div className="absolute bottom-2 right-2">
                        <span className={`text-sm font-bold px-2 py-0.5 rounded-full ${!course.price || course.price === 0
                            ? 'bg-green-500 text-white'
                            : 'bg-white text-gray-800'
                            }`}>
                            {formatPrice(course.price)}
                        </span>
                    </div>
                </div>

                <CardContent className="p-4 space-y-3">
                    {/* Level */}
                    {course.level && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium inline-block ${getLevelColor(course.level)}`}>
                            {course.level.charAt(0) + course.level.slice(1).toLowerCase()}
                        </span>
                    )}

                    {/* Title */}
                    <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors">
                        {course.title}
                    </h3>

                    {/* Description */}
                    {course.description && (
                        <p className="text-xs text-gray-500 line-clamp-2">{course.description}</p>
                    )}

                    {/* Meta row */}
                    <div className="flex items-center gap-3 text-xs text-gray-400 pt-1 border-t border-gray-50">
                        {course.totalLessons > 0 && (
                            <span className="flex items-center gap-1">
                                <BookOpen className="h-3 w-3" /> {course.totalLessons} lessons
                            </span>
                        )}
                        {course.duration && (
                            <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {formatDuration(course.duration)}
                            </span>
                        )}
                        {(course.currentEnrollments ?? 0) > 0 && (
                            <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" /> {course.currentEnrollments}
                            </span>
                        )}
                        {course.averageRating && course.averageRating > 0 && (
                            <span className="flex items-center gap-1 text-yellow-600">
                                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                {course.averageRating.toFixed(1)}
                            </span>
                        )}
                    </div>
                </CardContent>
            </Card>
        </Link>
    )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function ElearningCourseCataloguePage() {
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
    const [priceFilter, setPriceFilter] = useState('')  // 'free' | 'paid' | ''
    const [showFilters, setShowFilters] = useState(false)
    const [page, setPage] = useState(1)
    const pageSize = 12
    const [total, setTotal] = useState(0)

    // ── Fetch ──────────────────────────────────────────────────────────────


    const fetchData = async () => {
        setLoading(true)
        setError(null)
        try {
            let allCourses: Course[] = []
            let totalCount = 0

            if (activeOrg?.id) {
                // USER HAS AN ORGANIZATION - Show org courses + public courses
                console.log('User has org:', activeOrg.id)

                // 1. Fetch organization's own courses
                const orgCoursesData = await coursesService.list(activeOrg.id, {
                    search: search || undefined,
                    level: level || undefined,
                    page,
                    limit: pageSize,
                })

                // 2. Fetch public courses from ALL organizations (marketplace)
                const publicCoursesData = await coursesService.listPublicCourses({
                    search: search || undefined,
                    level: level || undefined,
                    page,
                    limit: pageSize,
                })

                // Combine both sets of courses
                const orgCourses = orgCoursesData.data ?? []
                const publicCourses = publicCoursesData.data ?? []

                // Remove duplicates (if a course appears in both - shouldn't happen but safe)
                const allCoursesMap = new Map()

                // Add org courses first (they take priority)
                orgCourses.forEach(course => allCoursesMap.set(course.id, course))

                // Add public courses that aren't already in org courses
                publicCourses.forEach(course => {
                    if (!allCoursesMap.has(course.id)) {
                        allCoursesMap.set(course.id, course)
                    }
                })

                allCourses = Array.from(allCoursesMap.values())
                totalCount = (orgCoursesData.meta?.total || 0) + (publicCoursesData.meta?.total || 0)

                // Fetch user's enrollments from their org
                const myEnrollments = await enrollmentsService.getMyEnrollments(activeOrg.id)
                const enrolled = new Set<string>(
                    (Array.isArray(myEnrollments) ? myEnrollments : [])
                        .filter((e: any) => e.status === EnrollmentStatus.ACTIVE || e.status === EnrollmentStatus.COMPLETED)
                        .map((e: any) => e.courseId)
                )
                setEnrolledIds(enrolled)

            } else {
                // USER HAS NO ORGANIZATION - Show ONLY public courses
                console.log('User has no org - showing only public courses')

                const publicCoursesData = await coursesService.listPublicCourses({
                    search: search || undefined,
                    level: level || undefined,
                    page,
                    limit: pageSize,
                })

                allCourses = publicCoursesData.data ?? []
                totalCount = publicCoursesData.meta?.total ?? 0

                // User has no org, so no enrollments to fetch
                setEnrolledIds(new Set())
            }

            // Apply price filter
            let filtered = allCourses
            if (priceFilter === 'free') {
                filtered = allCourses.filter((c: Course) => !c.price || c.price === 0)
            } else if (priceFilter === 'paid') {
                filtered = allCourses.filter((c: Course) => c.price && c.price > 0)
            }

            setCourses(filtered)
            setTotal(priceFilter ? filtered.length : totalCount)

        } catch (err: any) {
            console.error('Fetch error:', err)
            setError(err.response?.data?.message || err.message || 'Failed to load courses')
        } finally {
            setLoading(false)
        }
    }


    // useEffect(() => { fetchData() }, [activeOrg?.id, search, level, priceFilter, page, retryCount])

    useEffect(() => {
        fetchData()
    }, [activeOrg?.id, search, level, priceFilter, page, retryCount])

    const totalPages = Math.ceil(total / pageSize) || 1
    const activeFilterCount = [level, priceFilter].filter(Boolean).length

    return (

        <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">
            <Navbar />
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Course Catalogue</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Browse and enroll in available courses
                        {total > 0 && ` · ${total} course${total !== 1 ? 's' : ''}`}
                    </p>
                </div> */}
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                        {activeOrg?.id ? 'Course Catalogue' : 'Course Marketplace'}
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {activeOrg?.id
                            ? `Browse courses from ${activeOrg.name} and public marketplace`
                            : 'Discover free and paid courses from all organizations'
                        }
                        {total > 0 && ` · ${total} course${total !== 1 ? 's' : ''}`}
                    </p>
                </div>
                <Link href="/dashboard/elearning/my-learning">
                    <Button variant="outline" size="sm" className="gap-2">
                        <BookOpen className="h-4 w-4" /> My Learning
                    </Button>
                </Link>
            </div>

            {/* Search + Filter bar */}
            <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        placeholder="Search courses..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1) }}
                        className="pl-10"
                    />
                </div>

                {/* Mobile filter toggle */}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className="sm:hidden"
                >
                    <Filter className="h-4 w-4 mr-1" /> Filters
                    {activeFilterCount > 0 && (
                        <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
                            {activeFilterCount}
                        </Badge>
                    )}
                </Button>

                {/* Desktop filters */}
                <div className="hidden sm:flex gap-2">
                    <Select value={level} onValueChange={v => { setLevel(v); setPage(1) }}>
                        <SelectTrigger className="w-36">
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
                        <SelectTrigger className="w-32">
                            <SelectValue placeholder="Any price" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">Any price</SelectItem>
                            <SelectItem value="free">Free</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                        </SelectContent>
                    </Select>

                    {activeFilterCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setLevel(''); setPriceFilter(''); setPage(1) }}
                        >
                            <X className="h-4 w-4 mr-1" /> Clear
                        </Button>
                    )}

                    <Button variant="outline" size="sm" onClick={() => setRetryCount(c => c + 1)}>
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    </Button>
                </div>
            </div>

            {/* Mobile filters panel */}
            {showFilters && (
                <div className="sm:hidden bg-gray-50 p-3 rounded-xl border space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Filters</p>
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
                    <div className="flex gap-2">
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

            {/* Active filter chips */}
            {activeFilterCount > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-gray-500">Active filters:</span>
                    {level && (
                        <Badge
                            variant="outline"
                            className="text-xs cursor-pointer hover:bg-red-50"
                            onClick={() => setLevel('')}
                        >
                            {level.toLowerCase()} <X className="h-3 w-3 ml-1" />
                        </Badge>
                    )}
                    {priceFilter && (
                        <Badge
                            variant="outline"
                            className="text-xs cursor-pointer hover:bg-red-50"
                            onClick={() => setPriceFilter('')}
                        >
                            {priceFilter} <X className="h-3 w-3 ml-1" />
                        </Badge>
                    )}
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {[...Array(8)].map((_, i) => (
                        <div key={i} className="space-y-3">
                            <Skeleton className="h-44 rounded-xl" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                        </div>
                    ))}
                </div>
            )}

            {/* Error */}
            {error && !loading && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
                    <p className="text-red-700 font-medium mb-4">{error}</p>
                    <Button
                        onClick={() => setRetryCount(c => c + 1)}
                        variant="outline"
                        className="border-red-300 text-red-700"
                    >
                        <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                    </Button>
                </div>
            )}

            {/* Empty */}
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

            {/* Course Grid */}
            {!loading && !error && courses.length > 0 && (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {courses.map(course => (
                            <CourseCard
                                key={course.id}
                                course={course}
                                isEnrolled={enrolledIds.has(course.id)}
                                myOrgId={activeOrg?.id}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-4 border-t">
                            <p className="text-sm text-gray-500">
                                Page {page} of {totalPages} · {total} total
                            </p>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
