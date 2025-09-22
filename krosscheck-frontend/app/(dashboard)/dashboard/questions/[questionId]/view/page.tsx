'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { questionsService, Question } from '@/lib/services/questions.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/use-toast'
import { ArrowLeft, Edit, Trash2, Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EditorJSViewer } from '@/components/ui/editorjs/editorjs-viewer'
// ----------------------
// Types
// ----------------------

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED'
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

interface Option {
    key: string
    value: any
    text?: string
}

// ----------------------
// Helpers
// ----------------------

const parseEditor = (value?: unknown): any => {
    if (!value) return undefined
    if (typeof value === 'string') {
        try { return JSON.parse(value) } catch { return undefined }
    }
    return value
}

const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
        case 'EASY': return 'bg-green-100 text-green-800'
        case 'MEDIUM': return 'bg-yellow-100 text-yellow-800'
        case 'HARD': return 'bg-red-100 text-red-800'
        default: return 'bg-gray-100 text-gray-800'
    }
}

const getTypeLabel = (type: string) => {
    switch (type) {
        case 'MULTIPLE_CHOICE': return 'Multiple Choice'
        case 'TRUE_FALSE': return 'True/False'
        case 'OPEN_ENDED': return 'Open Ended'
        default: return type
    }
}

// ----------------------
// Component
// ----------------------

export default function QuestionViewPage() {
    const { org: activeOrg } = useAuth()
    const router = useRouter()
    const params = useParams()
    const questionId = params.questionId as string
    const { toast } = useToast()

    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState(false)
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    const [question, setQuestion] = useState<Question | null>(null)
    const [questionText, setQuestionText] = useState<any>(null)
    const [explanation, setExplanation] = useState<any>(null)
    const [options, setOptions] = useState<Option[]>([])

    // Fetch question data
    useEffect(() => {
        if (!activeOrg?.id || !questionId) return

        const fetchQuestion = async () => {
            setLoading(true)
            try {
                const q = await questionsService.getOne(activeOrg.id, questionId)
                setQuestion(q)
                setQuestionText(parseEditor(q.text))
                setExplanation(parseEditor(q.explanation))

                // Parse options
                if (q.options && typeof q.options === 'object') {
                    const parsedOptions: Option[] = Object.entries(q.options).map(([key, value]) => ({
                        key,
                        value: parseEditor((value as any).value),
                        text: (value as any).text
                    }))
                    setOptions(parsedOptions)
                }
            } catch (err: any) {
                toast({
                    title: 'Failed to load question',
                    description: err?.message || 'Please try again',
                    variant: 'destructive',
                })
                router.push('/dashboard/questions')
            } finally {
                setLoading(false)
            }
        }

        fetchQuestion()
    }, [questionId, activeOrg?.id, toast, router])


    const handleDelete = async () => {
        if (!activeOrg?.id || !questionId) return

        setDeleting(true)
        try {
            await questionsService.remove(activeOrg.id, questionId)
            toast({
                title: 'Question deleted',
                description: 'Question has been successfully deleted.',
            })
            router.push('/dashboard/questions')
        } catch (err: any) {
            toast({
                title: 'Delete failed',
                description: err?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setDeleting(false)
            setShowDeleteDialog(false)
        }
    }

    const handleEdit = () => {
        router.push(`/dashboard/questions/${questionId}`)
    }

    if (loading) {
        return (
            <div className="p-6 max-w-4xl mx-auto">
                <Card>
                    <CardContent className="p-8 text-center">
                        <div className="animate-pulse">Loading question details...</div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (!question) {
        return (
            <div className="p-6 max-w-4xl mx-auto">
                <Card>
                    <CardContent className="p-8 text-center">
                        <p>Question not found</p>
                        <Button onClick={() => router.push('/dashboard/questions')} className="mt-4">
                            Back to Questions
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => router.push('/dashboard/questions')} className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Questions
                </Button>

                <div className="flex gap-2">
                    <Button onClick={handleEdit} className="gap-2">
                        <Edit className="h-4 w-4" />
                        Edit
                    </Button>
                    <Button
                        variant="destructive"
                        className="gap-2"
                        onClick={() => setShowDeleteDialog(true)}
                    >
                        <Trash2 className="h-4 w-4" />
                        Delete
                    </Button>

                    {/* Delete Confirmation Dialog */}
                    <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Are you sure?</DialogTitle>
                                <DialogDescription>
                                    This action cannot be undone. This will permanently delete the question.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                >
                                    {deleting ? 'Deleting...' : 'Delete'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                </div>
            </div>

            {/* Question Card */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Question Details</CardTitle>
                        <div className="flex gap-2">
                            <Badge className={getDifficultyColor(question.difficulty || 'MEDIUM')}>
                                {question.difficulty || 'MEDIUM'}
                            </Badge>
                            <Badge variant="outline">
                                {getTypeLabel(question.type)}
                            </Badge>
                        </div>
                    </div>
                    <CardDescription>
                        ID: {question.id}
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Question Text */}
                    <div className="space-y-2">
                        <h3 className="font-semibold text-sm text-gray-500">Question Text</h3>
                        <div className="p-4 bg-gray-50 rounded-lg min-h-[100px]">
                            {questionText ? (
                                <EditorJSViewer data={questionText} />
                            ) : (
                                <p className="text-gray-500 italic">No question text</p>
                            )}
                        </div>
                    </div>

                    {/* Options (for MCQ and True/False) */}
                    {(question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') && options.length > 0 && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-sm text-gray-500">Options</h3>
                            {options.map((option) => (
                                <div
                                    key={option.key}
                                    className={`p-4 rounded-lg border ${question.correctAnswer === option.key
                                        ? 'border-green-200 bg-green-50'
                                        : 'border-gray-200 bg-white'
                                        }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className={`w-6 h-6 flex items-center justify-center rounded-full text-sm font-medium ${question.correctAnswer === option.key
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-gray-100 text-gray-800'
                                            }`}>
                                            {option.key}
                                        </div>

                                        <div className="flex-1">
                                            {option.value ? (
                                                <EditorJSViewer data={option.value} />
                                            ) : option.text ? (
                                                <div dangerouslySetInnerHTML={{ __html: option.text }} />
                                            ) : (
                                                <p className="text-gray-500 italic">No content</p>
                                            )}
                                        </div>

                                        {question.correctAnswer === option.key && (
                                            <Check className="h-5 w-5 text-green-600 flex-shrink-0" />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Correct Answer (for Open Ended) */}
                    {question.type === 'OPEN_ENDED' && question.correctAnswer && (
                        <div className="space-y-2">
                            <h3 className="font-semibold text-sm text-gray-500">Expected Answer</h3>
                            <div className="p-4 bg-blue-50 rounded-lg">
                                <p className="text-blue-800">{question.correctAnswer}</p>
                            </div>
                        </div>
                    )}

                    {/* Explanation */}
                    {explanation && (
                        <div className="space-y-2">
                            <h3 className="font-semibold text-sm text-gray-500">Explanation</h3>
                            <div className="p-4 bg-gray-50 rounded-lg">
                                <EditorJSViewer data={explanation} />
                            </div>
                        </div>
                    )}

                    {/* Tags */}
                    {question.tags && question.tags.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="font-semibold text-sm text-gray-500">Tags</h3>
                            <div className="flex flex-wrap gap-2">
                                {question.tags.map((tag, index) => (
                                    <Badge key={index} variant="secondary">
                                        {tag}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Metadata */}
                    <div className="pt-4 border-t">
                        <h3 className="font-semibold text-sm text-gray-500 mb-2">Question Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                                <span className="text-gray-600">Type:</span>{' '}
                                <span className="font-medium">{getTypeLabel(question.type)}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">Difficulty:</span>{' '}
                                <span className="font-medium">{question.difficulty || 'Not specified'}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">ID:</span>{' '}
                                <span className="font-mono text-xs">{question.id}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">Options:</span>{' '}
                                <span className="font-medium">{options.length}</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}