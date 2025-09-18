'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { questionsService, Question } from '@/lib/services/questions.service'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Trash, Edit, RefreshCw, Search, Plus, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import '@/styles/editorjs-renderer.css';
import EditorJsRenderer from '@/components/ui/editorjs/EditorJsRenderer';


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

    const fetchQuestions = async () => {
        if (!activeOrg?.id) return
        setLoading(true)
        setError(null)
        try {
            const skip = (page - 1) * pageSize
            const query = { search: search || undefined, difficulty: difficulty || undefined, tags: tags.length ? tags : undefined, skip, take: pageSize }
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
    // In your QuestionsListPage component, add this useEffect
useEffect(() => {
  if (questions.length > 0) {
    console.log('📋 Questions data:', questions);
    console.log('📝 First question text:', questions[0]?.text);
    console.log('🔍 Type of text:', typeof questions[0]?.text);
    
    // If it's an object, show its structure
    if (questions[0]?.text && typeof questions[0].text === 'object') {
      console.log('🏗️ Text object structure:', questions[0].text);
    }
  }
}, [questions]);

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
        if (!confirm('Are you sure you want to delete this question?')) return

        setDeletingId(questionId)
        try {
            await questionsService.remove(activeOrg.id, questionId)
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

    const totalPages = Math.ceil(total / pageSize) || 1

    

    return (
        <div className="p-6 space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Questions</h1>
                    <p className="text-gray-600 mt-1">Manage and organize your question bank</p>
                </div>

                <Link href="/dashboard/questions/create">
                    <Button className="bg-blue-600 hover:bg-blue-700 flex items-center">
                        <Plus className="h-4 w-4 mr-2" /> Create New Question
                    </Button>
                </Link>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Question List</CardTitle>
                            <CardDescription>
                                {total} question(s) found
                            </CardDescription>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Search questions..."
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
                                    setDifficulty(val)
                                    setPage(1)
                                }}
                                value={difficulty}
                            >
                                <SelectTrigger className="w-full md:w-48">
                                    <SelectValue placeholder="Filter by difficulty" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">All Difficulties</SelectItem>
                                    <SelectItem value="EASY">Easy</SelectItem>
                                    <SelectItem value="MEDIUM">Medium</SelectItem>
                                    <SelectItem value="HARD">Hard</SelectItem>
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
                            <h3 className="text-lg font-medium text-red-800 mb-2">Failed to load questions</h3>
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
                                            <TableHead className="font-semibold">Text</TableHead>
                                            <TableHead className="font-semibold">Type</TableHead>
                                            <TableHead className="font-semibold">Difficulty</TableHead>
                                            <TableHead className="font-semibold">Tags</TableHead>
                                            <TableHead className="font-semibold text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {questions.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                                                    <div className="flex flex-col items-center">
                                                        <Search className="h-12 w-12 text-gray-300 mb-2" />
                                                        <p className="text-lg font-medium">No questions found</p>
                                                        <p className="mt-1">
                                                            {search || difficulty ? 'Try adjusting your search or filter' : 'Get started by creating a new question'}
                                                        </p>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            questions.map((q) => (
                                                <TableRow key={q.id} className="hover:bg-gray-50">
                                                    <TableCell>
                                                        <div className="max-w-md">
                                                            <EditorJsRenderer
                                                                data={q.text}
                                                                className="line-clamp-2 text-sm"
                                                            />
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{q.type}</TableCell>
                                                    <TableCell>{q.difficulty || '-'}</TableCell>
                                                    <TableCell>{q.tags.join(', ') || '-'}</TableCell>
                                                    <TableCell>
                                                        <div className="flex justify-end gap-2">
                                                            <Link href={`/dashboard/questions/${q.id}`}>
                                                                <Button size="sm" variant="outline">
                                                                    <Edit className="h-4 w-4 mr-1" /> Edit
                                                                </Button>
                                                            </Link>
                                                            <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                disabled={deletingId === q.id}
                                                                onClick={() => handleDelete(q.id)}
                                                            >
                                                                <Trash className="h-4 w-4 mr-1" /> Delete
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
                            <div className="flex justify-between items-center mt-4">
                                <p className="text-sm text-gray-500">
                                    Page {page} of {totalPages} ({total} questions)
                                </p>
                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        disabled={page <= 1}
                                        onClick={() => setPage((p) => Math.max(p - 1, 1))}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        disabled={page >= totalPages}
                                        onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
