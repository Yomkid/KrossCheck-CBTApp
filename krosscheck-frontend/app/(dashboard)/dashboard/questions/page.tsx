'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { questionsService, Question } from '@/lib/services/questions.service'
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
    Filter,
    MoreVertical,
    X,
    FileText,
    Tag,
    Brain,
    Hash,
    Eye,
    Copy,
    Download,
    Upload,
    Layers
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import { EditorContentDisplay } from '@/components/ui/editor-content-display'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export default function QuestionsListPage() {
    const { org: activeOrg } = useAuth()
    const { toast } = useToast()

    const [questions, setQuestions] = useState<Question[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [difficulty, setDifficulty] = useState('')
    const [tags, setTags] = useState<string[]>([])
    const [page, setPage] = useState(1)
    const [pageSize] = useState(10)
    const [total, setTotal] = useState(0)
    const [retryCount, setRetryCount] = useState(0)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [showFilters, setShowFilters] = useState(false)
    const [selectedQuestions, setSelectedQuestions] = useState<string[]>([])

    const fetchQuestions = async () => {
        if (!activeOrg?.id) return
        setLoading(true)
        setError(null)
        try {
            const skip = (page - 1) * pageSize
            const query = {
                search: search || undefined,
                difficulty: difficulty || undefined,
                tags: tags.length ? tags : undefined,
                skip,
                take: pageSize
            }
            const data = await questionsService.list(activeOrg.id, query)
            setQuestions(data.items)
            setTotal(data.total)
        } catch (err: any) {
            console.error(err)
            setError(err.message || 'Failed to load questions')
            toast({
                title: "Error loading questions",
                description: err.message || 'Please try again',
                variant: "destructive"
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchQuestions()
    }, [activeOrg?.id, search, difficulty, tags, page, retryCount])

    const handleRetry = () => {
        setRetryCount(prev => prev + 1)
        toast({
            title: "Refreshing questions",
            description: "Fetching the latest question data..."
        })
    }

    const handleDelete = async (questionId: string) => {
        if (!activeOrg?.id) return
        if (!confirm('Are you sure you want to delete this question? This action cannot be undone.')) return

        setDeletingId(questionId)
        try {
            await questionsService.remove(questionId, activeOrg.id)
            toast({
                title: "Question deleted",
                description: "The question has been successfully deleted."
            })
            fetchQuestions()
        } catch (err: any) {
            toast({
                title: "Delete failed",
                description: err.response?.data?.message || 'Failed to delete question',
                variant: "destructive"
            })
        } finally {
            setDeletingId(null)
        }
    }

    const handleBulkDelete = async () => {
        if (!activeOrg?.id || selectedQuestions.length === 0) return
        if (!confirm(`Are you sure you want to delete ${selectedQuestions.length} selected questions?`)) return

        try {
            // Implement bulk delete logic here
            for (const questionId of selectedQuestions) {
                await questionsService.remove(questionId, activeOrg.id)
            }
            toast({
                title: "Questions deleted",
                description: `${selectedQuestions.length} questions have been deleted.`
            })
            setSelectedQuestions([])
            fetchQuestions()
        } catch (err: any) {
            toast({
                title: "Bulk delete failed",
                description: err.response?.data?.message || 'Failed to delete questions',
                variant: "destructive"
            })
        }
    }

    const handleQuestionSelect = (questionId: string) => {
        setSelectedQuestions(prev =>
            prev.includes(questionId)
                ? prev.filter(id => id !== questionId)
                : [...prev, questionId]
        )
    }

    const handleSelectAll = () => {
        if (selectedQuestions.length === questions.length) {
            setSelectedQuestions([])
        } else {
            setSelectedQuestions(questions.map(q => q.id))
        }
    }

    // Get difficulty color
    const getDifficultyColor = (difficulty?: string) => {
        switch (difficulty?.toUpperCase()) {
            case 'EASY':
                return 'text-green-600 bg-green-50 border-green-200'
            case 'MEDIUM':
                return 'text-yellow-600 bg-yellow-50 border-yellow-200'
            case 'HARD':
                return 'text-red-600 bg-red-50 border-red-200'
            default:
                return 'text-gray-600 bg-gray-50 border-gray-200'
        }
    }

    // Get question type icon
    const getQuestionTypeIcon = (type: string) => {
        switch (type?.toUpperCase()) {
            case 'MULTIPLE_CHOICE':
                return <Hash className="h-3 w-3" />
            case 'TRUE_FALSE':
                return <Brain className="h-3 w-3" />
            case 'SHORT_ANSWER':
                return <FileText className="h-3 w-3" />
            default:
                return <FileText className="h-3 w-3" />
        }
    }

    const totalPages = Math.ceil(total / pageSize) || 1

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
            {/* Header Section */}
            <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
                        <div className="flex items-center gap-3">
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Question Bank</h1>
                                <p className="text-sm text-gray-600 mt-1">Manage and organize your questions</p>
                            </div>
                            {selectedQuestions.length > 0 && (
                                <Badge variant="secondary" className="ml-2">
                                    {selectedQuestions.length} selected
                                </Badge>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Bulk Actions */}
                            {selectedQuestions.length > 0 && (
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleBulkDelete}
                                        className="text-red-600 border-red-200 hover:bg-red-50"
                                    >
                                        <Trash className="h-4 w-4 mr-2" />
                                        Delete Selected
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSelectedQuestions([])}
                                    >
                                        Clear
                                    </Button>
                                </>
                            )}

                            <Link href="/dashboard/questions/create">
                                <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800">
                                    <Plus className="h-4 w-4 mr-2" />
                                    <span className="hidden sm:inline">New Question</span>
                                    <span className="sm:hidden">New</span>
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-100 shadow-sm">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-blue-600">Total Questions</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">{total}</p>
                                </div>
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <FileText className="h-6 w-6 text-blue-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-50 to-white border-green-100 shadow-sm">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-green-600">This Page</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">{questions.length}</p>
                                </div>
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <Layers className="h-6 w-6 text-green-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-100 shadow-sm">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-purple-600">Page</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">
                                        {page} of {totalPages}
                                    </p>
                                </div>
                                <div className="p-2 bg-purple-100 rounded-lg">
                                    <Hash className="h-6 w-6 text-purple-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-50 to-white border-amber-100 shadow-sm">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-amber-600">Selected</p>
                                    <p className="text-2xl font-bold text-gray-900 mt-1">{selectedQuestions.length}</p>
                                </div>
                                <div className="p-2 bg-amber-100 rounded-lg">
                                    <Brain className="h-6 w-6 text-amber-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Card */}
                <Card className="border-0 shadow-sm bg-white">
                    <CardHeader className="pb-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-gray-600" />
                                    Question List
                                </CardTitle>
                                <CardDescription className="text-sm">
                                    {total} question{total !== 1 ? 's' : ''} found
                                </CardDescription>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                                {/* Search */}
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                    <Input
                                        placeholder="Search questions..."
                                        value={search}
                                        onChange={(e) => {
                                            setSearch(e.target.value)
                                            setPage(1)
                                        }}
                                        className="pl-10 text-sm"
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
                                    {(difficulty || tags.length > 0) && (
                                        <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center">
                                            {(difficulty ? 1 : 0) + tags.length}
                                        </Badge>
                                    )}
                                </Button>

                                {/* Desktop Filters */}
                                <div className="hidden sm:flex gap-2">
                                    <Select
                                        onValueChange={(val) => {
                                            setDifficulty(val)
                                            setPage(1)
                                        }}
                                        value={difficulty}
                                    >
                                        <SelectTrigger className="w-36">
                                            <SelectValue placeholder="Difficulty" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">All Levels</SelectItem>
                                            <SelectItem value="EASY">Easy</SelectItem>
                                            <SelectItem value="MEDIUM">Medium</SelectItem>
                                            <SelectItem value="HARD">Hard</SelectItem>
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

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline" size="sm">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem>
                                                <Download className="h-4 w-4 mr-2" />
                                                Export Questions
                                            </DropdownMenuItem>
                                            <DropdownMenuItem>
                                                <Upload className="h-4 w-4 mr-2" />
                                                Import Questions
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem>
                                                <Copy className="h-4 w-4 mr-2" />
                                                Duplicate Questions
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        </div>

                        {/* Mobile Filters Panel */}
                        {showFilters && (
                            <div className="sm:hidden bg-gray-50 p-3 rounded-lg space-y-3 mt-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-medium text-sm">Filters</h3>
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
                                        setDifficulty(val)
                                        setPage(1)
                                    }}
                                    value={difficulty}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Difficulty" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">All Levels</SelectItem>
                                        <SelectItem value="EASY">Easy</SelectItem>
                                        <SelectItem value="MEDIUM">Medium</SelectItem>
                                        <SelectItem value="HARD">Hard</SelectItem>
                                    </SelectContent>
                                </Select>

                                <div className="flex gap-2 pt-2">
                                    <Button
                                        onClick={() => {
                                            setDifficulty('')
                                            setTags([])
                                            setShowFilters(false)
                                        }}
                                        variant="outline"
                                        className="flex-1 text-sm"
                                    >
                                        Clear
                                    </Button>
                                    <Button
                                        onClick={() => setShowFilters(false)}
                                        className="flex-1 bg-blue-600 text-sm"
                                    >
                                        Apply
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardHeader>

                    <CardContent className="p-0">
                        {/* Loading State */}
                        {loading && (
                            <div className="p-6">
                                <div className="space-y-3">
                                    {[...Array(5)].map((_, i) => (
                                        <div key={i} className="flex items-center space-x-3 p-3 border rounded-lg">
                                            <Skeleton className="h-10 w-10 rounded" />
                                            <div className="space-y-2 flex-1">
                                                <Skeleton className="h-4 w-3/4" />
                                                <Skeleton className="h-3 w-1/2" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Error State */}
                        {error && !loading && (
                            <div className="p-6">
                                <div className="bg-red-50 border border-red-200 p-4 sm:p-6 rounded-lg text-center">
                                    <AlertCircle className="h-8 w-8 sm:h-12 sm:w-12 text-red-500 mx-auto mb-3" />
                                    <h3 className="text-base sm:text-lg font-medium text-red-800 mb-2">Failed to load questions</h3>
                                    <p className="text-sm sm:text-base text-red-600 mb-4">{error}</p>
                                    <Button
                                        onClick={handleRetry}
                                        variant="outline"
                                        className="border-red-300 text-red-700 text-sm"
                                    >
                                        <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Success State */}
                        {!loading && !error && (
                            <>
                                {/* Desktop Table */}
                                <div className="hidden md:block overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-gray-50">
                                            <TableRow>
                                                <TableHead className="w-[40px]">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedQuestions.length === questions.length && questions.length > 0}
                                                        onChange={handleSelectAll}
                                                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                </TableHead>
                                                <TableHead className="font-semibold w-[35%] min-w-[250px]">Question</TableHead>
                                                <TableHead className="font-semibold w-[15%]">Type</TableHead>
                                                <TableHead className="font-semibold w-[12%]">Difficulty</TableHead>
                                                <TableHead className="font-semibold w-[20%]">Tags</TableHead>
                                                <TableHead className="font-semibold text-right w-[12%]">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {questions.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                                                        <div className="flex flex-col items-center">
                                                            <Search className="h-10 w-10 text-gray-300 mb-2" />
                                                            <p className="text-base font-medium">No questions found</p>
                                                            <p className="text-sm mt-1">
                                                                {search || difficulty ? 'Try adjusting your search or filter' : 'Get started by creating a new question'}
                                                            </p>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                questions.map((q) => (
                                                    <TableRow key={q.id} className="hover:bg-gray-50">
                                                        <TableCell className="whitespace-nowrap">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedQuestions.includes(q.id)}
                                                                onChange={() => handleQuestionSelect(q.id)}
                                                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                            />
                                                        </TableCell>
                                                        <TableCell className="max-w-0">
                                                            <div className="min-w-0 space-y-1">
                                                                <div className="min-w-0">
                                                                    <EditorContentDisplay
                                                                        content={q.text}
                                                                        format="auto-detect"
                                                                        maxLength={100}
                                                                        className="font-medium text-gray-900 truncate block"
                                                                        showTooltip={true}
                                                                        allowBasicFormatting={false}
                                                                    />
                                                                </div>
                                                                <div className="text-xs text-gray-500 flex items-center gap-2">
                                                                    <span className="truncate">ID: {q.id.substring(0, 8)}...</span>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="whitespace-nowrap">
                                                            <Badge variant="outline" className="text-xs inline-flex items-center">
                                                                {getQuestionTypeIcon(q.type)}
                                                                <span className="ml-1">{q.type?.replace('_', ' ')}</span>
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="whitespace-nowrap">
                                                            <span className={`text-xs font-medium ${getDifficultyColor(q.difficulty || '')} px-2 py-1 rounded-full whitespace-nowrap`}>
                                                                {q.difficulty || 'Not set'}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex flex-wrap gap-1">
                                                                {q.tags?.slice(0, 2).map((tag, index) => (
                                                                    <Badge key={index} variant="secondary" className="text-xs whitespace-nowrap">
                                                                        <Tag className="h-3 w-3 mr-1" />
                                                                        {tag}
                                                                    </Badge>
                                                                ))}
                                                                {q.tags?.length > 2 && (
                                                                    <Badge variant="outline" className="text-xs whitespace-nowrap">
                                                                        +{q.tags.length - 2} more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="whitespace-nowrap">
                                                            <div className="flex justify-end">
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="h-8 w-8 p-0 data-[state=open]:bg-gray-100"
                                                                        >
                                                                            <MoreVertical className="h-4 w-4" />
                                                                            <span className="sr-only">Open menu</span>
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent align="end" className="w-40">
                                                                        <DropdownMenuItem asChild>
                                                                            <Link href={`/dashboard/questions/${q.id}`} className="cursor-pointer">
                                                                                <Eye className="h-4 w-4 mr-2" />
                                                                                View Details
                                                                            </Link>
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem asChild>
                                                                            <Link href={`/dashboard/questions/${q.id}/edit`} className="cursor-pointer">
                                                                                <Edit className="h-4 w-4 mr-2" />
                                                                                Edit Question
                                                                            </Link>
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem
                                                                            onClick={() => {
                                                                                navigator.clipboard.writeText(q.id)
                                                                                toast({
                                                                                    title: "Copied",
                                                                                    description: "Question ID copied to clipboard"
                                                                                })
                                                                            }}
                                                                        >
                                                                            <Copy className="h-4 w-4 mr-2" />
                                                                            Copy ID
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuSeparator />
                                                                        <DropdownMenuItem
                                                                            onClick={() => handleDelete(q.id)}
                                                                            className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                                                                            disabled={deletingId === q.id}
                                                                        >
                                                                            {deletingId === q.id ? (
                                                                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                                                            ) : (
                                                                                <Trash className="h-4 w-4 mr-2" />
                                                                            )}
                                                                            Delete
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

                                {/* Mobile Card View */}
                                <div className="md:hidden space-y-3 p-4">
                                    {questions.length === 0 ? (
                                        <div className="text-center py-8 text-gray-500">
                                            <Search className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                                            <p className="text-lg font-medium">No questions found</p>
                                            <p className="text-sm mt-1">
                                                {search || difficulty ? 'Try adjusting your search or filter' : 'Get started by creating a new question'}
                                            </p>
                                        </div>
                                    ) : (
                                        questions.map((q) => (
                                            <Card key={q.id} className="overflow-hidden">
                                                <CardContent className="p-4">
                                                    <div className="flex justify-between items-start gap-3">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedQuestions.includes(q.id)}
                                                                    onChange={() => handleQuestionSelect(q.id)}
                                                                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                                                                />
                                                                <div className="space-y-1">
                                                                    <div className="font-medium text-gray-900 line-clamp-2">
                                                                        <EditorContentDisplay
                                                                            content={q.text}
                                                                            format="auto-detect"
                                                                            maxLength={60}
                                                                            className="font-medium text-gray-900"
                                                                            showTooltip={true}
                                                                            allowBasicFormatting={false}
                                                                        />
                                                                    </div>
                                                                    <div className="flex flex-wrap gap-2">
                                                                        <Badge variant="outline" className="text-xs">
                                                                            {q.type?.replace('_', ' ')}
                                                                        </Badge>
                                                                        <span className={`text-xs font-medium ${getDifficultyColor(q.difficulty)} px-2 py-0.5 rounded-full`}>
                                                                            {q.difficulty || 'Not set'}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Tags */}
                                                            {q.tags && q.tags.length > 0 && (
                                                                <div className="flex flex-wrap gap-1 mt-2">
                                                                    {q.tags.slice(0, 3).map((tag, index) => (
                                                                        <Badge key={index} variant="secondary" className="text-xs">
                                                                            {tag}
                                                                        </Badge>
                                                                    ))}
                                                                    {q.tags.length > 3 && (
                                                                        <Badge variant="outline" className="text-xs">
                                                                            +{q.tags.length - 3}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                                    <MoreVertical className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuItem asChild>
                                                                    <Link href={`/dashboard/questions/${q.id}`}>
                                                                        <Eye className="h-4 w-4 mr-2" />
                                                                        View Details
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem asChild>
                                                                    <Link href={`/dashboard/questions/${q.id}/edit`}>
                                                                        <Edit className="h-4 w-4 mr-2" />
                                                                        Edit
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    onClick={() => handleDelete(q.id)}
                                                                    className="text-red-600"
                                                                    disabled={deletingId === q.id}
                                                                >
                                                                    {deletingId === q.id ? (
                                                                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                                                    ) : (
                                                                        <Trash className="h-4 w-4 mr-2" />
                                                                    )}
                                                                    Delete
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))
                                    )}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="border-t p-4">
                                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                                            <div className="text-sm text-gray-700">
                                                Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to{' '}
                                                <span className="font-medium">{Math.min(page * pageSize, total)}</span> of{' '}
                                                <span className="font-medium">{total}</span> questions
                                            </div>

                                            <div className="flex items-center space-x-2">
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

                                                {/* Mobile page indicator */}
                                                <div className="flex items-center sm:hidden">
                                                    <span className="text-sm px-2">
                                                        {page} of {totalPages}
                                                    </span>
                                                </div>

                                                {/* Desktop page numbers */}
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
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}