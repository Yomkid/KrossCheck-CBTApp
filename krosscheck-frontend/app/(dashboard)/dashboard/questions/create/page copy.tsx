'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { questionsService, Question } from '@/lib/services/questions.service'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { Plus, Trash, Check, X } from 'lucide-react'

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED'
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

export default function QuestionFormPage() {
    const { org: activeOrg } = useAuth()
    const router = useRouter()
    const searchParams = useSearchParams()
    const questionId = searchParams.get('id') // edit mode if id exists
    const { toast } = useToast()

    const [loading, setLoading] = useState(false)
    const [question, setQuestion] = useState<Partial<Question>>({})
    const [options, setOptions] = useState<{ key: string; value: string }[]>([])
    const [correctAnswer, setCorrectAnswer] = useState<string>('')
    const [type, setType] = useState<QuestionType>('MULTIPLE_CHOICE')
    const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM')

    // Fetch existing question if edit
    useEffect(() => {
        if (questionId && activeOrg?.id) {
            setLoading(true)
            questionsService.getOne(activeOrg.id, questionId)
                .then(q => {
                    setQuestion(q)
                    setType(q.type as QuestionType)
                    setDifficulty(q.difficulty as Difficulty || 'MEDIUM')
                    if (q.options) {
                        // Safely convert options to string values
                        const convertedOptions = Object.entries(q.options).map(([key, value]) => ({
                            key,
                            value: typeof value === 'string' ? value : String(value)
                        }))
                        setOptions(convertedOptions)
                        setCorrectAnswer(q.correctAnswer || '')
                    }
                })
                .catch(err => {
                    toast({
                        title: "Failed to load question",
                        description: err.message || 'Please try again',
                        variant: "destructive"
                    })
                })
                .finally(() => setLoading(false))
        }
    }, [questionId, activeOrg?.id, toast])

    const handleOptionChange = (index: number, value: string) => {
        const updated = [...options]
        updated[index].value = value
        setOptions(updated)
    }

    const addOption = () => {
        setOptions([...options, { key: String.fromCharCode(65 + options.length), value: '' }])
    }

    const removeOption = (index: number) => {
        const updated = options.filter((_, i) => i !== index)
        setOptions(updated)
        if (correctAnswer === options[index].key) setCorrectAnswer('')
    }

    const handleSubmit = async () => {
        if (!activeOrg?.id) return
        if (!question.text) {
            toast({ title: "Validation Error", description: "Question text is required", variant: "destructive" })
            return
        }
        if (type === 'MULTIPLE_CHOICE') {
            if (options.length < 2) {
                toast({ title: "Validation Error", description: "At least 2 options required", variant: "destructive" })
                return
            }
            if (!correctAnswer) {
                toast({ title: "Validation Error", description: "Select correct answer", variant: "destructive" })
                return
            }
            // Validate that all options have values
            const emptyOptions = options.filter(opt => !opt.value.trim())
            if (emptyOptions.length > 0) {
                toast({ title: "Validation Error", description: "All options must have text", variant: "destructive" })
                return
            }
        }

        const dto = {
            text: question.text,
            type,
            options: type === 'MULTIPLE_CHOICE' ? Object.fromEntries(options.map(o => [o.key, o.value])) : undefined,
            correctAnswer: type === 'MULTIPLE_CHOICE' ? correctAnswer : undefined,
            explanation: question.explanation,
            difficulty: difficulty,
            tags: question.tags,
        }

        setLoading(true)
        try {
            if (questionId) {
                await questionsService.update(activeOrg.id, questionId, dto)
                toast({ title: "Question updated", description: "Question successfully updated." })
            } else {
                await questionsService.create(activeOrg.id, dto)
                toast({ title: "Question created", description: "Question successfully created." })
            }
            router.push('/dashboard/questions')
        } catch (err: any) {
            toast({
                title: questionId ? "Update failed" : "Create failed",
                description: err.response?.data?.message || err.message || 'Something went wrong',
                variant: "destructive"
            })
        } finally {
            setLoading(false)
        }
    }

    const getTypeDisplayName = (type: QuestionType) => {
        switch (type) {
            case 'MULTIPLE_CHOICE': return 'Multiple Choice'
            case 'TRUE_FALSE': return 'True / False'
            case 'OPEN_ENDED': return 'Open Ended'
            default: return type
        }
    }

    const getDifficultyDisplayName = (diff: Difficulty) => {
        switch (diff) {
            case 'EASY': return 'Easy'
            case 'MEDIUM': return 'Medium'
            case 'HARD': return 'Hard'
            default: return diff
        }
    }

    return (
        <div className="p-6 max-w-3xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle>{questionId ? 'Edit Question' : 'Create New Question'}</CardTitle>
                    <CardDescription>
                        {questionId ? 'Update your question details' : 'Fill the form to create a new question'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="question-text">Question Text *</Label>
                        <Textarea
                            id="question-text"
                            placeholder="Enter question text"
                            value={question.text || ''}
                            onChange={e => setQuestion({ ...question, text: e.target.value })}
                            className="min-h-[100px]"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="question-type">Question Type</Label>
                            <Select value={type} onValueChange={val => setType(val as QuestionType)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select question type">
                                        {getTypeDisplayName(type)}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="MULTIPLE_CHOICE">Multiple Choice</SelectItem>
                                    <SelectItem value="TRUE_FALSE">True / False</SelectItem>
                                    <SelectItem value="OPEN_ENDED">Open Ended</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="difficulty">Difficulty</Label>
                            <Select value={difficulty} onValueChange={val => setDifficulty(val as Difficulty)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select difficulty">
                                        {getDifficultyDisplayName(difficulty)}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="EASY">Easy</SelectItem>
                                    <SelectItem value="MEDIUM">Medium</SelectItem>
                                    <SelectItem value="HARD">Hard</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {type === 'MULTIPLE_CHOICE' && (
                        <div className="space-y-3">
                            <Label>Options *</Label>
                            <div className="space-y-3">
                                {options.map((opt, idx) => (
                                    <div key={idx} className="flex gap-2 items-center">
                                        <span className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 text-sm font-medium">
                                            {opt.key}
                                        </span>
                                        <Input
                                            className="flex-1"
                                            placeholder={`Option ${opt.key}`}
                                            value={opt.value}
                                            onChange={e => handleOptionChange(idx, e.target.value)}
                                        />
                                        <Button
                                            type="button"
                                            variant={correctAnswer === opt.key ? "default" : "outline"}
                                            size="sm"
                                            className="w-24 gap-2"
                                            onClick={() => setCorrectAnswer(correctAnswer === opt.key ? '' : opt.key)}
                                        >
                                            {correctAnswer === opt.key ? (
                                                <>
                                                    <Check className="h-4 w-4" />
                                                    Correct
                                                </>
                                            ) : (
                                                <>
                                                    <X className="h-4 w-4" />
                                                    Mark Correct
                                                </>
                                            )}
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={() => removeOption(idx)}
                                            disabled={options.length <= 2}
                                        >
                                            <Trash className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                            <Button variant="outline" size="sm" onClick={addOption}>
                                <Plus className="h-4 w-4 mr-2" /> Add Option
                            </Button>

                            {correctAnswer && (
                                <div className="text-sm text-green-600 flex items-center gap-2">
                                    <Check className="h-4 w-4" />
                                    Option {correctAnswer} is marked as correct
                                </div>
                            )}
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="explanation">Explanation</Label>
                        <Textarea
                            id="explanation"
                            placeholder="Optional explanation for the answer"
                            value={question.explanation || ''}
                            onChange={e => setQuestion({ ...question, explanation: e.target.value })}
                            className="min-h-[80px]"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="tags">Tags (comma separated)</Label>
                        <Input
                            id="tags"
                            placeholder="e.g., algebra, geometry, calculus"
                            value={question.tags?.join(', ') || ''}
                            onChange={e => setQuestion({ ...question, tags: e.target.value.split(',').map(t => t.trim()) })}
                        />
                    </div>

                    <div className="flex gap-4 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.push('/dashboard/questions')}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="min-w-[150px]"
                        >
                            {loading ? 'Saving...' : (questionId ? 'Update Question' : 'Create Question')}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}