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
                  onClick={() => activeOrg && examsService.exportCsv(activeOrg.id, { search, status })}
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => activeOrg && examsService.exportXlsx(activeOrg.id, { search, status })}
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  Export Excel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <div className="hidden sm:flex gap-2">
              <Button
                onClick={() => activeOrg && examsService.exportCsv(activeOrg.id, { search, status })}
                variant="outline"
                size="sm"
                className="text-xs sm:text-sm"
              >
                CSV
              </Button>
              <Button
                onClick={() => activeOrg && examsService.exportXlsx(activeOrg.id, { search, status })}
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
              <div className="hidden md:block rounded-md border">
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
                            <Search className="h-10 w-10 text-gray-300 mb-2" />
                            <p className="text-base font-medium">No exams found</p>
                            <p className="text-sm mt-1">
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
                              <div className="font-medium text-gray-900 truncate max-w-xs">{exam.title}</div>
                              <div className="text-sm text-gray-500 truncate max-w-xs">{exam.description}</div>
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(exam.status)}</TableCell>
                          <TableCell className="whitespace-nowrap">{exam.duration} min</TableCell>
                          <TableCell className="whitespace-nowrap">{exam.passingScore}%</TableCell>
                          <TableCell>{exam.questionCount || 0}</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1 sm:gap-2">
                              <Link href={`/dashboard/exams/${exam.id}`}>
                                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 sm:p-2 sm:w-auto">
                                  <Edit className="h-3.5 w-3.5 sm:mr-1" />
                                  <span className="hidden sm:inline">Edit</span>
                                </Button>
                              </Link>

                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 sm:p-2 sm:w-auto"
                                onClick={async () => {
                                  if (!activeOrg?.id) return
                                  const newStatus = exam.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
                                  await examsService.update(activeOrg.id, exam.id, { status: newStatus })
                                  fetchExams()
                                }}
                              >
                                <Eye className="h-3.5 w-3.5 sm:mr-1" />
                                <span className="hidden sm:inline">
                                  {exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                                </span>
                              </Button>

                              <Link href={`/dashboard/exams/exam-question/${exam.id}`}>
                                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 sm:p-2 sm:w-auto">
                                  <Plus className="h-3.5 w-3.5 sm:mr-1" />
                                  <span className="hidden sm:inline">Questions</span>
                                </Button>
                              </Link>

                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 sm:p-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={() => handleDelete(exam.id)}
                                disabled={deletingId === exam.id}
                              >
                                {deletingId === exam.id ? (
                                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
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
                            <p className="text-sm text-gray-500 truncate mt-1">{exam.description}</p>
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
                                onClick={async () => {
                                  if (!activeOrg?.id) return
                                  const newStatus = exam.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
                                  await examsService.update(activeOrg.id, exam.id, { status: newStatus })
                                  fetchExams()
                                }}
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

              {/* Pagination */}
              {total > pageSize && (
                <div className="flex flex-col sm:flex-row items-center justify-between mt-4 sm:mt-6 gap-3">
                  <div className="text-sm text-gray-700">
                    Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(page * pageSize, total)}</span> of{' '}
                    <span className="font-medium">{total}</span> exams
                  </div>
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span className="hidden sm:inline ml-1">Previous</span>
                    </Button>
                    
                    {/* Mobile simplified pagination */}
                    <div className="flex items-center sm:hidden">
                      <span className="text-sm px-2">
                        {page} of {totalPages}
                      </span>
                    </div>
                    
                    {/* Desktop pagination numbers */}
                    <div className="hidden sm:flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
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
                      className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3"
                    >
                      <span className="hidden sm:inline mr-1">Next</span>
                      <ChevronRight className="h-4 w-4" />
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