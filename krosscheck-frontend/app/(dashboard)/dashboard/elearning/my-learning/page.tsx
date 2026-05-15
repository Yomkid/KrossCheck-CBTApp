'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { enrollmentsService, Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Search, RefreshCw, BookOpen, Clock, CheckCircle,
    AlertCircle, Star, Users, TrendingUp, Award,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: EnrollmentStatus) {
    const map: Record<EnrollmentStatus, { label: string; className: string }> = {
        [EnrollmentStatus.ACTIVE]: { label: 'Active', className: 'bg-green-50 text-green-700 border-green-200' },
        [EnrollmentStatus.COMPLETED]: { label: 'Completed', className: 'bg-blue-50 text-blue-700 border-blue-200' },
        [EnrollmentStatus.EXPIRED]: { label: 'Expired', className: 'bg-orange-50 text-orange-700 border-orange-200' },
        [EnrollmentStatus.CANCELLED]: { label: 'Cancelled', className: 'bg-red-50 text-red-700 border-red-200' },
        [EnrollmentStatus.PENDING]: { label: 'Pending', className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
    }
    const s = map[status] ?? { label: status, className: '' }
    return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

function ProgressBar({ value }: { value: number }) {
    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Progress</span>
                <span className="font-medium text-gray-700">{Math.round(value)}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-500 ${value >= 100 ? 'bg-blue-500' : value >= 50 ? 'bg-green-500' : 'bg-yellow-400'
                        }`}
                    style={{ width: `${Math.min(100, value)}%` }}
                />
            </div>
        </div>
    )
}

function formatDuration(minutes?: number) {
    if (!minutes) return null
    const h = Math.floor(minutes / 60)
    const m = Math.round(minutes % 60)
    if (h === 0) return `${m}m`
    return m === 0 ? `${h}h` : `${h}h ${m}m`
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function MyLearningPage() {
    const { org: activeOrg, user } = useAuth()
    const { toast } = useToast()

    const [enrollments, setEnrollments] = useState<Enrollment[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [retryCount, setRetryCount] = useState(0)

    // const fetchEnrollments = async () => {
    //     setLoading(true);
    //     setError(null);
    //     try {
    //         let data: Enrollment[] = [];
    //         if (activeOrg?.id) {
    //             // Use org-specific endpoint (includes org courses + public courses enrolled via org)
    //             data = await enrollmentsService.getMyEnrollments(activeOrg.id, {
    //                 status: statusFilter as EnrollmentStatus || undefined,
    //             });
    //         } else {
    //             // Use the new global endpoint for users without an active org
    //             data = await enrollmentsService.getMyGlobalEnrollments();
    //         }

    //         // Apply status filter if needed (global endpoint may not support it)
    //         let filteredData = data;
    //         if (statusFilter && !activeOrg?.id) {
    //             filteredData = data.filter(e => e.status === statusFilter);
    //         }
    //         setEnrollments(filteredData);
    //     } catch (err: any) {
    //         setError(err.response?.data?.message || err.message || 'Failed to load enrollments');
    //     } finally {
    //         setLoading(false);
    //     }
    // };


    // Remove the `activeOrg` dependency entirely for fetching.
    const fetchEnrollments = async () => {
        if (!user) return;  // not logged in
        setLoading(true);
        setError(null);
        try {
            const data = await enrollmentsService.getMyGlobalEnrollments();
            let filtered = data;
            if (statusFilter) {
                filtered = data.filter(e => e.status === statusFilter);
            }
            if (search) {
                filtered = filtered.filter(e =>
                    e.course?.title?.toLowerCase().includes(search.toLowerCase())
                );
            }
            setEnrollments(filtered);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchEnrollments() }, [activeOrg?.id, statusFilter, retryCount])

    // ── Filtered ───────────────────────────────────────────────────────────

    const filtered = enrollments.filter(e => {
        if (!search) return true
        const q = search.toLowerCase()
        return e.course?.title?.toLowerCase().includes(q)
    })

    // ── Stats ──────────────────────────────────────────────────────────────

    const total = enrollments.length
    const active = enrollments.filter(e => e.status === EnrollmentStatus.ACTIVE).length
    const completed = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED).length
    const avgProg = total > 0
        ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / total)
        : 0

    if (loading) {
        return (
            <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
                <Skeleton className="h-8 w-48" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="p-6 max-w-6xl mx-auto">
                <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
                    <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
                    <p className="text-red-700 font-medium mb-4">{error}</p>
                    <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
                        <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="p-3 sm:p-4 md:p-6 max-w-6xl mx-auto space-y-6">

            {/* Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">My Learning</h1>
                <p className="text-sm text-gray-500 mt-1">
                    {user?.firstName ? `Welcome back, ${user.firstName}!` : 'Your enrolled courses'}
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                    { icon: <BookOpen className="h-5 w-5" />, label: 'Enrolled', value: total, color: 'bg-blue-50 text-blue-600' },
                    { icon: <TrendingUp className="h-5 w-5" />, label: 'Active', value: active, color: 'bg-green-50 text-green-600' },
                    { icon: <CheckCircle className="h-5 w-5" />, label: 'Done', value: completed, color: 'bg-purple-50 text-purple-600' },
                    { icon: <Star className="h-5 w-5" />, label: 'Avg Progress', value: `${avgProg}%`, color: 'bg-orange-50 text-orange-600' },
                ].map(({ icon, label, value, color }) => (
                    <Card key={label} className="border-0 shadow-sm">
                        <CardContent className="p-4 flex items-center gap-3">
                            <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                                {icon}
                            </div>
                            <div>
                                <p className="text-xs text-gray-500">{label}</p>
                                <p className="text-xl font-bold text-gray-900">{value}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Search + filter */}
            <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        placeholder="Search courses..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-40">
                        <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="">All</SelectItem>
                        <SelectItem value={EnrollmentStatus.ACTIVE}>Active</SelectItem>
                        <SelectItem value={EnrollmentStatus.COMPLETED}>Completed</SelectItem>
                        <SelectItem value={EnrollmentStatus.EXPIRED}>Expired</SelectItem>
                    </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={() => setRetryCount(c => c + 1)}>
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </Button>
            </div>

            {/* Course Cards */}
            {filtered.length === 0 ? (
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
                    <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="font-semibold text-gray-600">
                        {search || statusFilter ? 'No courses match your filters' : "You haven't enrolled in any courses yet"}
                    </p>
                    {!search && !statusFilter && (
                        <Link href="/dashboard/courses">
                            <Button size="sm" className="mt-4 bg-blue-600 hover:bg-blue-700">
                                Browse Courses
                            </Button>
                        </Link>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map(enrollment => (
                        <Card key={enrollment.id} className="border shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                            {/* Thumbnail */}
                            <div className="relative h-40 bg-gradient-to-br from-blue-100 to-blue-50 overflow-hidden">
                                {enrollment.course?.thumbnail ? (
                                    <img
                                        src={enrollment.course.thumbnail}
                                        alt=""
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <BookOpen className="h-10 w-10 text-blue-300" />
                                    </div>
                                )}
                                <div className="absolute top-2 right-2">
                                    {getStatusBadge(enrollment.status)}
                                </div>
                                {enrollment.certificateIssued && (
                                    <div className="absolute top-2 left-2">
                                        <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                                            <Award className="h-3 w-3 mr-1" /> Certified
                                        </Badge>
                                    </div>
                                )}
                            </div>

                            <CardContent className="p-4 space-y-3">
                                <div>
                                    <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 leading-snug">
                                        {enrollment.course?.title ?? 'Untitled Course'}
                                    </h3>
                                </div>

                                <ProgressBar value={enrollment.progress} />

                                <div className="flex items-center justify-between text-xs text-gray-500">
                                    <span className="flex items-center gap-1">
                                        <BookOpen className="h-3 w-3" />
                                        {enrollment.completedLessons}/{enrollment.totalLessons} lessons
                                    </span>
                                    {enrollment.course?.duration && (
                                        <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {formatDuration(enrollment.course.duration)}
                                        </span>
                                    )}
                                </div>

                                <Link href={`/dashboard/e-learning/courses/${enrollment.courseId}/learn`}>
                                    <Button className="w-full h-8 text-xs bg-blue-600 hover:bg-blue-700" size="sm">
                                        {enrollment.status === EnrollmentStatus.COMPLETED
                                            ? 'Review Course'
                                            : enrollment.progress > 0
                                                ? 'Continue Learning'
                                                : 'Start Learning'}
                                    </Button>
                                </Link>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}