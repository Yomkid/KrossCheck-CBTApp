'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { examsService, Exam } from '@/lib/services/exams.service'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EditorContentDisplay } from '@/components/ui/editor-content-display'
import {
    Trash,
    Edit,
    RefreshCw,
    Search,
    Plus,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    Eye,
    FileDown,
    Download,
    Filter,
    X
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export default function ExamsListPage() {
    const { org: activeOrg } = useAuth()
    const { toast } = useToast()
    const [exams, setExams] = useState<Exam[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize] = useState(10)
    const [total, setTotal] = useState(0)
    const [retryCount, setRetryCount] = useState(0)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [showFilters, setShowFilters] = useState(false)

    // Add this debugging to see what's happening
    useEffect(() => {
        console.log('🔍 activeOrg object:', activeOrg)
        console.log('🔍 activeOrg.id:', activeOrg?.id)
        console.log('🔍 activeOrg.id type:', typeof activeOrg?.id)
    }, [activeOrg])

    const fetchExams = async () => {
        if (!activeOrg?.id) return
        setLoading(true)
        setError(null)
        try {
            const skip = (page - 1) * pageSize
            const query = {
                search: search || undefined,
                status: status || undefined,
                skip,
                take: pageSize
            }

            const data = await examsService.list(activeOrg.id, query)
            setExams(data.items)
            setTotal(data.total)
        } catch (err: any) {
            console.error(err)
            setError(err.message || 'Failed to load exams')
            toast({
                title: "Error loading exams",
                description: err.message || 'Please try again',
                variant: "destructive"
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchExams()
    }, [activeOrg?.id, search, status, page, retryCount])

    const handleRetry = () => {
        setRetryCount(prev => prev + 1)
        toast({
            title: "Refreshing exams",
            description: "Fetching the latest exam data..."
        })
    }

    const handleDelete = async (examId: string) => {
        if (!activeOrg?.id) return
        if (!confirm('Are you sure you want to delete this exam? This action cannot be undone.')) return

        setDeletingId(examId)
        try {
            await examsService.remove(examId, activeOrg.id)
            toast({
                title: "Exam deleted",
                description: "The exam has been successfully deleted."
            })
            fetchExams()
        } catch (err: any) {
            console.error('Delete error:', err)
            toast({
                title: "Delete failed",
                description: err.response?.data?.message || 'Failed to delete exam',
                variant: "destructive"
            })
        } finally {
            setDeletingId(null)
        }
    }

    const handlePublishToggle = async (examId: string, currentStatus: string) => {
        if (!activeOrg?.id) return

        const newStatus = currentStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'

        try {
            await examsService.update(examId, activeOrg.id, { status: newStatus })

            toast({
                title: `Exam ${newStatus === 'PUBLISHED' ? 'published' : 'unpublished'}`,
                description: `The exam has been ${newStatus === 'PUBLISHED' ? 'published' : 'moved to draft'}.`
            })

            fetchExams()
        } catch (err: any) {
            console.error('Publish toggle error:', err)
            toast({
                title: "Operation failed",
                description: err.response?.data?.message || 'Failed to update exam status',
                variant: "destructive"
            })
        }
    }

    const handleExportCsv = async () => {
        if (!activeOrg?.id) return

        try {
            await examsService.exportCsv(activeOrg.id, { search, status })
        } catch (err: any) {
            console.error('Export CSV error:', err)
            toast({
                title: "Export failed",
                description: err.response?.data?.message || 'Failed to export exams',
                variant: "destructive"
            })
        }
    }

    const handleExportXlsx = async () => {
        if (!activeOrg?.id) return

        try {
            await examsService.exportXlsx(activeOrg.id, { search, status })
        } catch (err: any) {
            console.error('Export XLSX error:', err)
            toast({
                title: "Export failed",
                description: err.response?.data?.message || 'Failed to export exams',
                variant: "destructive"
            })
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'DRAFT':
                return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs">Draft</Badge>
            case 'PUBLISHED':
                return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">Published</Badge>
            case 'ARCHIVED':
                return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200 text-xs">Archived</Badge>
            default:
                return <Badge variant="outline" className="text-xs">{status}</Badge>
        }
    }

    const totalPages = Math.ceil(total / pageSize) || 1

    return (
        <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 max-w-7xl mx-auto">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Exams</h1>
                    <p className="text-gray-600 text-sm sm:text-base mt-1">Manage and organize your examination content</p>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    {/* Export Buttons - Mobile dropdown, Desktop buttons */}
                    <div className="flex gap-2 w-full sm:w-auto">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild className="sm:hidden">
                                <Button variant="outline" size="sm" className="flex-1 sm:flex-none">
                                    <Download className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                    onClick={() => handleExportCsv()}
                                >
                                    <FileDown className="h-4 w-4 mr-2" />
                                    Export CSV
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => handleExportXlsx()}
                                >
                                    <FileDown className="h-4 w-4 mr-2" />
                                    Export Excel
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <div className="hidden sm:flex gap-2">
                            <Button
                                onClick={() => handleExportCsv()}
                                variant="outline"
                                size="sm"
                                className="text-xs sm:text-sm"
                            >
                                CSV
                            </Button>
                            <Button
                                onClick={() => handleExportXlsx()}
                                variant="outline"
                                size="sm"
                                className="text-xs sm:text-sm"
                            >
                                Excel
                            </Button>
                        </div>
                    </div>

                    <Link href="/dashboard/exams/create" className="w-full sm:w-auto">
                        <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto text-sm sm:text-base">
                            <Plus className="h-4 w-4 mr-1 sm:mr-2" />
                            <span className="hidden xs:inline">Create New Exam</span>
                            <span className="xs:hidden">New Exam</span>
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Main Card */}
            <Card className="border-0 sm:border shadow-none sm:shadow-sm">
                <CardHeader className="pb-3 px-3 sm:px-6">
                    <div className="flex flex-col gap-3">
                        <div>
                            <CardTitle className="text-lg sm:text-xl">Exam List</CardTitle>
                            <CardDescription className="text-sm sm:text-base">
                                {total} exam{total !== 1 ? 's' : ''} found
                            </CardDescription>
                        </div>

                        {/* Search and Filter Bar */}
                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Search exams..."
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value)
                                        setPage(1)
                                    }}
                                    className="pl-10 text-sm sm:text-base"
                                />
                            </div>

                            {/* Mobile Filter Toggle */}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowFilters(!showFilters)}
                                className="sm:hidden"
                            >
                                <Filter className="h-4 w-4 mr-1" />
                                Filters
                                {status && (
                                    <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center">
                                        1
                                    </Badge>
                                )}
                            </Button>

                            {/* Desktop Filters */}
                            <div className="hidden sm:flex gap-2">
                                <Select
                                    onValueChange={(val) => {
                                        setStatus(val)
                                        setPage(1)
                                    }}
                                    value={status}
                                >
                                    <SelectTrigger className="w-full sm:w-48">
                                        <SelectValue placeholder="Filter by status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">All Status</SelectItem>
                                        <SelectItem value="DRAFT">Draft</SelectItem>
                                        <SelectItem value="PUBLISHED">Published</SelectItem>
                                        <SelectItem value="ARCHIVED">Archived</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Button
                                    onClick={handleRetry}
                                    variant="outline"
                                    className="whitespace-nowrap"
                                >
                                    <RefreshCw className="h-4 w-4" />
                                    <span className="hidden sm:inline ml-1">Refresh</span>
                                </Button>
                            </div>
                        </div>

                        {/* Mobile Filters Panel */}
                        {showFilters && (
                            <div className="sm:hidden bg-gray-50 p-3 rounded-lg space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-medium">Filters</h3>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setShowFilters(false)}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>

                                <Select
                                    onValueChange={(val) => {
                                        setStatus(val)
                                        setPage(1)
                                    }}
                                    value={status}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Filter by status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">All Status</SelectItem>
                                        <SelectItem value="DRAFT">Draft</SelectItem>
                                        <SelectItem value="PUBLISHED">Published</SelectItem>
                                        <SelectItem value="ARCHIVED">Archived</SelectItem>
                                    </SelectContent>
                                </Select>

                                <div className="flex gap-2 pt-2">
                                    <Button
                                        onClick={() => {
                                            setStatus('')
                                            setShowFilters(false)
                                        }}
                                        variant="outline"
                                        className="flex-1"
                                    >
                                        Clear
                                    </Button>
                                    <Button
                                        onClick={() => setShowFilters(false)}
                                        className="flex-1 bg-blue-600"
                                    >
                                        Apply
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </CardHeader>

                <CardContent className="px-3 sm:px-6">
                    {/* Loading State */}
                    {loading && (
                        <div className="space-y-3">
                            {[...Array(3)].map((_, i) => (
                                <div key={i} className="flex items-center space-x-3 p-3 border rounded-lg">
                                    <Skeleton className="h-10 w-10 rounded" />
                                    <div className="space-y-2 flex-1">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-3 w-1/2" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Error State */}
                    {error && !loading && (
                        <div className="bg-red-50 border border-red-200 p-4 sm:p-6 rounded-lg text-center">
                            <AlertCircle className="h-8 w-8 sm:h-12 sm:w-12 text-red-500 mx-auto mb-3" />
                            <h3 className="text-base sm:text-lg font-medium text-red-800 mb-2">Failed to load exams</h3>
                            <p className="text-sm sm:text-base text-red-600 mb-4">{error}</p>
                            <Button
                                onClick={handleRetry}
                                variant="outline"
                                className="border-red-300 text-red-700 text-sm"
                            >
                                <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                            </Button>
                        </div>
                    )}

                    {/* Success State - Desktop Table */}
                    {!loading && !error && (
                        <>

                            // Enhanced Desktop Table with EditorContentDisplay and unique design
                            <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
                                <Table>
                                    <TableHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                                        <TableRow className="border-b border-blue-100">
                                            <TableHead className="font-semibold text-gray-700 w-[35%] min-w-[200px]">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1 h-5 bg-blue-600 rounded-full"></div>
                                                    Title & Description
                                                </div>
                                            </TableHead>
                                            <TableHead className="font-semibold text-gray-700 w-[12%]">Status</TableHead>
                                            <TableHead className="font-semibold text-gray-700 w-[12%]">Duration</TableHead>
                                            <TableHead className="font-semibold text-gray-700 w-[13%]">Passing Score</TableHead>
                                            <TableHead className="font-semibold text-gray-700 w-[13%]">Questions</TableHead>
                                            <TableHead className="font-semibold text-gray-700 w-[15%] text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="bg-white">
                                        {exams.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-12 text-gray-500">
                                                    <div className="flex flex-col items-center">
                                                        <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mb-4">
                                                            <Search className="h-8 w-8 text-blue-600" />
                                                        </div>
                                                        <p className="text-lg font-semibold text-gray-900">No exams found</p>
                                                        <p className="text-sm mt-2 text-gray-500">
                                                            {search || status ? 'Try adjusting your search or filter' : 'Get started by creating a new exam'}
                                                        </p>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            exams.map((exam, index) => (
                                                <TableRow
                                                    key={exam.id}
                                                    className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all duration-200 border-b border-gray-100 group"
                                                >
                                                    <TableCell className="max-w-0">
                                                        <div className="min-w-0 py-2">
                                                            {/* Title with gradient underline on hover */}
                                                            <div className="flex items-start gap-2 mb-2">
                                                                <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm">
                                                                    {index + 1}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                                                                        <EditorContentDisplay
                                                                            content={exam.title}
                                                                            format="auto-detect"
                                                                            maxLength={60}
                                                                            className="text-sm leading-tight"
                                                                            showTooltip={true}
                                                                            allowBasicFormatting={false}
                                                                        />
                                                                    </div>
                                                                    {/* Enhanced description with editor support */}
                                                                    <div className="mt-1">
                                                                        <EditorContentDisplay
                                                                            content={exam.description}
                                                                            format="auto-detect"
                                                                            maxLength={100}
                                                                            className="text-xs text-gray-500 leading-relaxed"
                                                                            showTooltip={true}
                                                                            allowBasicFormatting={true}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            {getStatusBadge(exam.status)}
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
                                                                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                            </div>
                                                            <span className="font-medium text-gray-700">{exam.duration} min</span>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                                                                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                            </div>
                                                            <span className="font-medium text-gray-700">{exam.passingScore}%</span>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                                                                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                            </div>
                                                            <span className="font-medium text-gray-700">{exam.questionCount || 0}</span>
                                                        </div>
                                                    </TableCell>

                                                    <TableCell className="whitespace-nowrap">
                                                        <div className="flex justify-end">
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="h-9 w-9 p-0 hover:bg-blue-50 hover:text-blue-600 rounded-lg data-[state=open]:bg-blue-100 transition-all"
                                                                    >
                                                                        <MoreVertical className="h-4 w-4" />
                                                                        <span className="sr-only">Open menu</span>
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="w-56 shadow-lg">
                                                                    <DropdownMenuItem asChild>
                                                                        <Link href={`/dashboard/exams/${exam.id}`} className="cursor-pointer">
                                                                            <Eye className="h-4 w-4 mr-2 text-blue-600" />
                                                                            <span>View Exam</span>
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem asChild>
                                                                        <Link href={`/dashboard/exams/${exam.id}/edit`} className="cursor-pointer">
                                                                            <Edit className="h-4 w-4 mr-2 text-green-600" />
                                                                            <span>Edit Exam</span>
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem
                                                                        onClick={() => handlePublishToggle(exam.id, exam.status)}
                                                                        className="cursor-pointer"
                                                                    >
                                                                        <Eye className="h-4 w-4 mr-2 text-purple-600" />
                                                                        <span>{exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</span>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem asChild>
                                                                        <Link href={`/dashboard/exams/exam-question/${exam.id}`} className="cursor-pointer">
                                                                            <Plus className="h-4 w-4 mr-2 text-indigo-600" />
                                                                            <span>Assign Questions</span>
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem
                                                                        onClick={() => handleDelete(exam.id)}
                                                                        className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                                                                        disabled={deletingId === exam.id}
                                                                    >
                                                                        {deletingId === exam.id ? (
                                                                            <>
                                                                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                                                                <span>Deleting...</span>
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <Trash className="h-4 w-4 mr-2" />
                                                                                <span>Delete Exam</span>
                                                                            </>
                                                                        )}
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Enhanced Mobile Card View with Editor Display */}
                            <div className="md:hidden space-y-3">
                                {exams.length === 0 ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Search className="h-10 w-10 text-blue-600" />
                                        </div>
                                        <p className="text-lg font-semibold text-gray-900">No exams found</p>
                                        <p className="text-sm mt-2">
                                            {search || status ? 'Try adjusting your search or filter' : 'Get started by creating a new exam'}
                                        </p>
                                    </div>
                                ) : (
                                    exams.map((exam, index) => (
                                        <Card
                                            key={exam.id}
                                            className="overflow-hidden border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-all duration-200 bg-gradient-to-br from-white to-blue-50/20"
                                        >
                                            <CardContent className="p-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex-1 min-w-0 flex items-start gap-3">
                                                        {/* Number badge */}
                                                        <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm">
                                                            {index + 1}
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            {/* Title with editor support */}
                                                            <h3 className="font-semibold text-gray-900 mb-1">
                                                                <EditorContentDisplay
                                                                    content={exam.title}
                                                                    format="auto-detect"
                                                                    maxLength={50}
                                                                    className="text-sm leading-tight"
                                                                    showTooltip={true}
                                                                    allowBasicFormatting={false}
                                                                />
                                                            </h3>

                                                            {/* Description with editor support */}
                                                            <div className="text-xs text-gray-500 leading-relaxed">
                                                                <EditorContentDisplay
                                                                    content={exam.description}
                                                                    format="auto-detect"
                                                                    maxLength={80}
                                                                    className="line-clamp-2"
                                                                    showTooltip={true}
                                                                    allowBasicFormatting={true}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 w-8 p-0 hover:bg-blue-100 hover:text-blue-600 rounded-lg flex-shrink-0"
                                                            >
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-48">
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/dashboard/exams/${exam.id}`}>
                                                                    <Eye className="h-4 w-4 mr-2 text-blue-600" />
                                                                    View Exam
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/dashboard/exams/${exam.id}/edit`}>
                                                                    <Edit className="h-4 w-4 mr-2 text-green-600" />
                                                                    Edit Exam
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/dashboard/exams/exam-question/${exam.id}`}>
                                                                    <Plus className="h-4 w-4 mr-2 text-indigo-600" />
                                                                    Assign Questions
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() => handlePublishToggle(exam.id, exam.status)}
                                                            >
                                                                <Eye className="h-4 w-4 mr-2 text-purple-600" />
                                                                {exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleDelete(exam.id)}
                                                                className="text-red-600"
                                                                disabled={deletingId === exam.id}
                                                            >
                                                                {deletingId === exam.id ? (
                                                                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                                                ) : (
                                                                    <Trash className="h-4 w-4 mr-2" />
                                                                )}
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>

                                                {/* Enhanced Stats Grid */}
                                                <div className="grid grid-cols-2 gap-3 text-sm mt-4 pt-4 border-t border-gray-100">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                                            <svg className="w-4 h-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                            </svg>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-xs text-gray-500">Status</div>
                                                            <div className="mt-0.5">{getStatusBadge(exam.status)}</div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                                            <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                            </svg>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-xs text-gray-500">Duration</div>
                                                            <div className="font-medium text-gray-700 text-sm">{exam.duration} min</div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-green-50 to-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                                            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                            </svg>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-xs text-gray-500">Passing Score</div>
                                                            <div className="font-medium text-gray-700 text-sm">{exam.passingScore}%</div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                                            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                            </svg>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-xs text-gray-500">Questions</div>
                                                            <div className="font-medium text-gray-700 text-sm">{exam.questionCount || 0}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                )}
                            </div>


                            {/* Mobile Card View - Keep as is */}
                            <div className="md:hidden space-y-3">
                                {exams.length === 0 ? (
                                    <div className="text-center py-8 text-gray-500">
                                        <Search className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                        <p className="text-lg font-medium">No exams found</p>
                                        <p className="text-sm mt-1">
                                            {search || status ? 'Try adjusting your search or filter' : 'Get started by creating a new exam'}
                                        </p>
                                    </div>
                                ) : (
                                    exams.map((exam) => (
                                        <Card key={exam.id} className="overflow-hidden">
                                            <CardContent className="p-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="font-medium text-gray-900 truncate">{exam.title}</h3>
                                                        <EditorContentDisplay
                                                            content={exam.description}
                                                            format="auto-detect"
                                                            maxLength={80}
                                                            className="text-sm text-gray-500"
                                                            showTooltip={true}
                                                            allowBasicFormatting={false}
                                                        />
                                                    </div>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/dashboard/exams/${exam.id}`}>
                                                                    <Eye className="h-4 w-4 mr-2" />
                                                                    View Exam
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/dashboard/exams/${exam.id}/edit`}>
                                                                    <Edit className="h-4 w-4 mr-2" />
                                                                    Edit Exam
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/dashboard/exams/exam-question/${exam.id}`}>
                                                                    <Plus className="h-4 w-4 mr-2" />
                                                                    Assign Questions
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() => handlePublishToggle(exam.id, exam.status)}
                                                            >
                                                                <Eye className="h-4 w-4 mr-2" />
                                                                {exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleDelete(exam.id)}
                                                                className="text-red-600"
                                                                disabled={deletingId === exam.id}
                                                            >
                                                                {deletingId === exam.id ? (
                                                                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                                                ) : (
                                                                    <Trash className="h-4 w-4 mr-2" />
                                                                )}
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3 text-sm">
                                                    <div className="space-y-1">
                                                        <div className="text-gray-500">Status</div>
                                                        <div>{getStatusBadge(exam.status)}</div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <div className="text-gray-500">Duration</div>
                                                        <div>{exam.duration} min</div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <div className="text-gray-500">Passing Score</div>
                                                        <div>{exam.passingScore}%</div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <div className="text-gray-500">Questions</div>
                                                        <div>{exam.questionCount || 0}</div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                )}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}