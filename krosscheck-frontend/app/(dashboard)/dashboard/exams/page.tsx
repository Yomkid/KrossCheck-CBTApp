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
import { Trash, Edit, RefreshCw, Search, Plus, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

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

    const fetchExams = async () => {
        if (!activeOrg?.id) return
        setLoading(true)
        setError(null)
        try {
            const skip = (page - 1) * pageSize
            const query = { search: search || undefined, status: status || undefined, skip, take: pageSize }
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
            await examsService.remove(activeOrg.id, examId)
            toast({
                title: "Exam deleted",
                description: "The exam has been successfully deleted."
            })
            fetchExams()
        } catch (err: any) {
            toast({
                title: "Delete failed",
                description: err.response?.data?.message || 'Failed to delete exam',
                variant: "destructive"
            })
        } finally {
            setDeletingId(null)
        }
    }



    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'DRAFT':
                return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">Draft</Badge>
            case 'PUBLISHED':
                return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">Published</Badge>
            case 'ARCHIVED':
                return <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200">Archived</Badge>
            default:
                return <Badge variant="outline">{status}</Badge>
        }
    }

    const totalPages = Math.ceil(total / pageSize) || 1

    return (
        <div className="p-6 space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Exams</h1>
                    <p className="text-gray-600 mt-1">Manage and organize your examination content</p>
                </div>

                <div>
                    {activeOrg && (
                        <div className="flex gap-2">
                            <Button
                                onClick={() => examsService.exportCsv(activeOrg.id, { search, status })}
                                className="px-3 py-1 bg-blue-600 text-white rounded"
                            >
                                Export CSV
                            </Button>
                            <Button
                                onClick={() => examsService.exportXlsx(activeOrg.id, { search, status })}
                                className="px-3 py-1 bg-green-600 text-white rounded"
                            >
                                Export XLSX
                            </Button>
                        </div>
                    )}
                </div>




                <Link href="/dashboard/exams/create">
                    <Button className="bg-blue-600 hover:bg-blue-700">
                        <Plus className="h-4 w-4 mr-2" /> Create New Exam
                    </Button>
                </Link>



            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Exam List</CardTitle>
                            <CardDescription>
                                {total} exam(s) found
                            </CardDescription>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Search exams..."
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value)
                                        setPage(1)
                                    }}
                                    className="pl-10 w-full md:w-64"
                                />
                            </div>

                            <Select
                                onValueChange={(val) => {
                                    setStatus(val)
                                    setPage(1)
                                }}
                                value={status}
                            >
                                <SelectTrigger className="w-full md:w-48">
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">All Status</SelectItem>
                                    <SelectItem value="DRAFT">Draft</SelectItem>
                                    <SelectItem value="PUBLISHED">Published</SelectItem>
                                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button onClick={handleRetry} variant="outline" className="whitespace-nowrap">
                                <RefreshCw className="h-4 w-4 mr-1" /> Refresh
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Loading State */}
                    {loading && (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                                    <Skeleton className="h-12 w-12 rounded-full" />
                                    <div className="space-y-2 flex-1">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-4 w-1/2" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Error State */}
                    {error && !loading && (
                        <div className="bg-red-50 border border-red-200 p-6 rounded-lg text-center">
                            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-red-800 mb-2">Failed to load exams</h3>
                            <p className="text-red-600 mb-4">{error}</p>
                            <Button onClick={handleRetry} variant="outline" className="border-red-300 text-red-700">
                                <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                            </Button>
                        </div>
                    )}

                    {/* Success State */}
                    {!loading && !error && (
                        <>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader className="bg-gray-50">
                                        <TableRow>
                                            <TableHead className="font-semibold">Title</TableHead>
                                            <TableHead className="font-semibold">Status</TableHead>
                                            <TableHead className="font-semibold">Duration</TableHead>
                                            <TableHead className="font-semibold">Passing Score</TableHead>
                                            <TableHead className="font-semibold">Questions</TableHead>
                                            <TableHead className="font-semibold text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {exams.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                                                    <div className="flex flex-col items-center">
                                                        <Search className="h-12 w-12 text-gray-300 mb-2" />
                                                        <p className="text-lg font-medium">No exams found</p>
                                                        <p className="mt-1">
                                                            {search || status ? 'Try adjusting your search or filter' : 'Get started by creating a new exam'}
                                                        </p>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            exams.map((exam) => (
                                                <TableRow key={exam.id} className="hover:bg-gray-50">
                                                    <TableCell>
                                                        <div>
                                                            <div className="font-medium text-gray-900">{exam.title}</div>
                                                            <div className="text-sm text-gray-500 mt-1 line-clamp-1">{exam.description}</div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{getStatusBadge(exam.status)}</TableCell>
                                                    <TableCell>{exam.duration} min</TableCell>
                                                    <TableCell>{exam.passingScore}%</TableCell>
                                                    <TableCell>{exam.questionCount || 0}</TableCell>
                                                    <TableCell>
                                                        <div className="flex justify-end gap-2">
                                                            <Link href={`/dashboard/exams/${exam.id}`}>
                                                                <Button size="sm" variant="outline" className="h-8">
                                                                    <Edit className="h-3.5 w-3.5 mr-1" /> Edit
                                                                </Button>
                                                            </Link>

                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-8"
                                                                onClick={async () => {
                                                                    if (!activeOrg?.id) return
                                                                    const newStatus = exam.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
                                                                    await examsService.update(activeOrg.id, exam.id, { status: newStatus })
                                                                    fetchExams()
                                                                }}
                                                            >
                                                                {exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                                            </Button>

                                                            <Link href={`/dashboard/exams/exam-question/${exam.id}`}>
                                                                <Button size="sm" variant="outline" className="h-8">
                                                                    <Edit className="h-3.5 w-3.5 mr-1" /> Assign Questions
                                                                </Button>
                                                            </Link>

                                                            <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                className="h-8"
                                                                onClick={() => handleDelete(exam.id)}
                                                                disabled={deletingId === exam.id}
                                                            >
                                                                {deletingId === exam.id ? (
                                                                    <RefreshCw className="h-3.5 w-3.5 mr-1 animate-spin" />
                                                                ) : (
                                                                    <Trash className="h-3.5 w-3.5 mr-1" />
                                                                )}
                                                                Delete
                                                            </Button>
                                                        </div>

                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            {total > pageSize && (
                                <div className="flex items-center justify-between mt-6">
                                    <div className="text-sm text-gray-700">
                                        Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to{' '}
                                        <span className="font-medium">{Math.min(page * pageSize, total)}</span> of{' '}
                                        <span className="font-medium">{total}</span> exams
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPage(page - 1)}
                                            disabled={page === 1}
                                            className="h-9"
                                        >
                                            <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                                        </Button>
                                        <div className="flex items-center space-x-1">
                                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                // Show pages around current page
                                                let pageNum
                                                if (totalPages <= 5) {
                                                    pageNum = i + 1
                                                } else if (page <= 3) {
                                                    pageNum = i + 1
                                                } else if (page >= totalPages - 2) {
                                                    pageNum = totalPages - 4 + i
                                                } else {
                                                    pageNum = page - 2 + i
                                                }

                                                return (
                                                    <Button
                                                        key={pageNum}
                                                        variant={page === pageNum ? "default" : "outline"}
                                                        size="sm"
                                                        className="h-9 w-9 p-0"
                                                        onClick={() => setPage(pageNum)}
                                                    >
                                                        {pageNum}
                                                    </Button>
                                                )
                                            })}
                                            {totalPages > 5 && (
                                                <span className="px-2 text-sm">...</span>
                                            )}
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPage(page + 1)}
                                            disabled={page === totalPages}
                                            className="h-9"
                                        >
                                            Next <ChevronRight className="h-4 w-4 ml-1" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}