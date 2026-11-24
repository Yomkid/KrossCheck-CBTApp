'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { examsService } from '@/lib/services/exams.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { AlertCircle, RefreshCw, ArrowLeft, Plus, Info, HelpCircle, Clock, Target, Repeat, Globe } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface CreateExamForm {
    title: string
    description: string
    duration: number
    passingScore: number
    maxAttempts: number
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
    questionLimit?: number | null // ✅ ADD THIS LINE
}

export default function CreateExamPage() {
    const { org: activeOrg } = useAuth()
    const { toast } = useToast()
    const router = useRouter()

    const [form, setForm] = useState<CreateExamForm>({
        title: '',
        description: '',
        duration: 60,
        passingScore: 70,
        maxAttempts: 3,
        status: 'DRAFT',
        questionLimit: 50, // ✅ ADD THIS - default to 50
    })

    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [sourcePastQuestionId, setSourcePastQuestionId] = useState('')

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const title = params.get('title')
        const description = params.get('description')
        const sourceId = params.get('sourcePastQuestion')

        if (title || description) {
            setForm(prev => ({
                ...prev,
                ...(title ? { title } : {}),
                ...(description ? { description } : {}),
            }))
        }

        if (sourceId) setSourcePastQuestionId(sourceId)
    }, [])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setForm(prev => ({
            ...prev,
            [name]: name === 'duration' || name === 'passingScore' || name === 'maxAttempts' ? Number(value) : value
        }))
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    const handleDescriptionChange = (description: string) => {
        setForm(prev => ({ ...prev, description }))
        if (errors.description) {
            setErrors(prev => ({ ...prev, description: '' }))
        }
    }

    const handleSelectChange = (name: keyof CreateExamForm, value: string) => {
        setForm(prev => ({ ...prev, [name]: value as CreateExamForm["status"] }))
    }

    const validateForm = () => {
        const newErrors: Record<string, string> = {}

        if (!form.title.trim()) {
            newErrors.title = 'Title is required'
        }

        const strippedDescription = form.description.replace(/<[^>]*>/g, '').trim()
        if (!strippedDescription) {
            newErrors.description = 'Description is required'
        }

        if (form.duration < 1) {
            newErrors.duration = 'Duration must be at least 1 minute'
        }

        if (form.passingScore < 0 || form.passingScore > 100) {
            newErrors.passingScore = 'Passing score must be between 0 and 100'
        }

        if (form.maxAttempts < 1) {
            newErrors.maxAttempts = 'Maximum attempts must be at least 1'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!activeOrg) return

        if (!validateForm()) return

        setLoading(true)

        try {
            const result = await examsService.create(activeOrg.id, form)

            toast({
                title: "Exam created successfully!",
                description: "Your exam has been created and is ready for questions.",
            })

            // Redirect to exam edit page or stay with reset form
            setTimeout(() => {
                router.push(`/dashboard/exams/${result.id}`)
            }, 1500)

        } catch (err: any) {
            console.error(err)
            const errorMessage = err.response?.data?.message || 'Failed to create exam'

            toast({
                title: "Error creating exam",
                description: errorMessage,
                variant: "destructive"
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Mobile Header */}
            <div className="sticky top-0 z-10 bg-white border-b px-3 py-3 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Link href="/dashboard/exams">
                            <Button variant="ghost" size="icon" className="h-9 w-9">
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                        </Link>
                        <div className="hidden sm:block">
                            <h1 className="text-2xl font-bold text-gray-900">Create New Exam</h1>
                            <p className="text-sm text-gray-600">Set up a new examination for your organization</p>
                        </div>
                        <div className="sm:hidden">
                            <h1 className="text-lg font-bold text-gray-900">New Exam</h1>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => router.push('/dashboard/exams')}
                            className="hidden sm:flex"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            form="create-exam-form"
                            disabled={loading}
                            className="bg-blue-600 hover:bg-blue-700 px-4 sm:px-6"
                        >
                            {loading ? (
                                <>
                                    <RefreshCw className="animate-spin h-4 w-4 mr-2" />
                                    <span className="hidden sm:inline">Creating...</span>
                                    <span className="sm:hidden">Save</span>
                                </>
                            ) : (
                                <>
                                    <Plus className="h-4 w-4 mr-2" />
                                    <span className="hidden sm:inline">Create Exam</span>
                                    <span className="sm:hidden">Create</span>
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>

            <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-6xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Form Column */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Desktop Header */}
                        {/* <div className="hidden sm:block">
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">Create New Exam</h1>
                            <p className="text-gray-600">Set up a new examination for your organization</p>
                        </div> */}

                        <Card className="shadow-none sm:shadow-sm">
                            <CardHeader className="px-4 sm:px-6 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <Info className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg sm:text-xl">Exam Details</CardTitle>
                                        <CardDescription className="text-sm sm:text-base">
                                            Fill in the basic information for your new exam
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="px-4 sm:px-6">
                                <form id="create-exam-form" onSubmit={handleSubmit} className="space-y-6">
                                    {sourcePastQuestionId && (
                                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                                            <p className="font-semibold">Practice test from a Past Question</p>
                                            <p className="mt-1">
                                                The exam details have been prefilled. Add the questions manually after creating the exam. The PDF is not automatically converted into interactive questions.
                                            </p>
                                        </div>
                                    )}
                                    {/* Title Field */}
                                    <div className="space-y-2">
                                        <Label htmlFor="title" className="text-sm font-medium">
                                            Exam Title *
                                        </Label>
                                        <Input
                                            id="title"
                                            name="title"
                                            value={form.title}
                                            onChange={handleChange}
                                            placeholder="e.g., JavaScript Fundamentals Assessment"
                                            className={`text-sm sm:text-base ${errors.title ? "border-red-500" : ""}`}
                                        />
                                        {errors.title && (
                                            <p className="text-sm text-red-500 flex items-center gap-2">
                                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                {errors.title}
                                            </p>
                                        )}
                                    </div>

                                    {/* Description Field */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="description" className="text-sm font-medium">
                                                Description *
                                            </Label>
                                            <span className="text-xs text-gray-500">
                                                {form.description.replace(/<[^>]*>/g, '').length}/1000 chars
                                            </span>
                                        </div>
                                        <div className="min-h-[200px]">
                                            <RichTextEditor
                                                value={form.description}
                                                onChange={handleDescriptionChange}
                                                placeholder="Describe the purpose, scope, and instructions for this exam..."
                                                error={!!errors.description}
                                                className="min-h-[150px] text-sm"
                                            />
                                        </div>
                                        {errors.description && (
                                            <p className="text-sm text-red-500 flex items-center gap-2">
                                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                {errors.description}
                                            </p>
                                        )}
                                    </div>

                                    {/* Settings Grid */}
                                    <div className="space-y-4">
                                        <Label className="text-sm font-medium">Exam Settings</Label>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {/* Duration */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <Clock className="h-4 w-4 text-gray-500" />
                                                    <Label htmlFor="duration" className="text-sm font-medium">
                                                        Duration (minutes) *
                                                    </Label>
                                                </div>
                                                <Input
                                                    id="duration"
                                                    name="duration"
                                                    type="number"
                                                    value={form.duration}
                                                    onChange={handleChange}
                                                    min={1}
                                                    max={480}
                                                    className={errors.duration ? "border-red-500" : ""}
                                                />
                                                {errors.duration && (
                                                    <p className="text-xs text-red-500">{errors.duration}</p>
                                                )}
                                                <p className="text-xs text-gray-500">1-480 minutes</p>
                                            </div>

                                            {/* Passing Score */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <Target className="h-4 w-4 text-gray-500" />
                                                    <Label htmlFor="passingScore" className="text-sm font-medium">
                                                        Passing Score (%) *
                                                    </Label>
                                                </div>
                                                <div className="relative">
                                                    <Input
                                                        id="passingScore"
                                                        name="passingScore"
                                                        type="number"
                                                        value={form.passingScore}
                                                        onChange={handleChange}
                                                        min={0}
                                                        max={100}
                                                        className={`pr-10 ${errors.passingScore ? "border-red-500" : ""}`}
                                                    />
                                                    <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                                                        %
                                                    </span>
                                                </div>
                                                {errors.passingScore && (
                                                    <p className="text-xs text-red-500">{errors.passingScore}</p>
                                                )}
                                            </div>

                                            {/* Max Attempts */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <Repeat className="h-4 w-4 text-gray-500" />
                                                    <Label htmlFor="maxAttempts" className="text-sm font-medium">
                                                        Max Attempts *
                                                    </Label>
                                                </div>
                                                <Input
                                                    id="maxAttempts"
                                                    name="maxAttempts"
                                                    type="number"
                                                    value={form.maxAttempts}
                                                    onChange={handleChange}
                                                    min={1}
                                                    max={10}
                                                    className={errors.maxAttempts ? "border-red-500" : ""}
                                                />
                                                {errors.maxAttempts && (
                                                    <p className="text-xs text-red-500">{errors.maxAttempts}</p>
                                                )}
                                                <p className="text-xs text-gray-500">1-10 attempts</p>
                                            </div>

                                            {/* Question Limit */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <HelpCircle className="h-4 w-4 text-gray-500" />
                                                    <Label htmlFor="questionLimit" className="text-sm font-medium">
                                                        Question Limit
                                                    </Label>
                                                </div>
                                                <Input
                                                    id="questionLimit"
                                                    name="questionLimit"
                                                    type="number"
                                                    value={form.questionLimit ?? ''}
                                                    onChange={handleChange}
                                                    min={1}
                                                    max={500}
                                                    placeholder="Leave empty for all questions"
                                                    className={errors.questionLimit ? "border-red-500" : ""}
                                                />
                                                {errors.questionLimit && (
                                                    <p className="text-xs text-red-500">{errors.questionLimit}</p>
                                                )}
                                                <p className="text-xs text-gray-500">
                                                    {form.questionLimit
                                                        ? `Students will see ${form.questionLimit} random questions`
                                                        : "Students will see ALL questions (no limit)"}
                                                </p>
                                            </div>

                                            {/* Status Selector */}
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <Globe className="h-4 w-4 text-gray-500" />
                                                    <Label htmlFor="status" className="text-sm font-medium">
                                                        Status
                                                    </Label>
                                                </div>
                                                <Select
                                                    value={form.status}
                                                    onValueChange={(val) => handleSelectChange('status', val)}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="DRAFT">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
                                                                Draft
                                                            </div>
                                                        </SelectItem>
                                                        <SelectItem value="PUBLISHED">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                                                                Published
                                                            </div>
                                                        </SelectItem>
                                                        <SelectItem value="ARCHIVED">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-2 w-2 rounded-full bg-gray-500"></div>
                                                                Archived
                                                            </div>
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <div className="text-xs text-gray-600 p-3 bg-gray-50 rounded-md mt-2">
                                                    {form.status === 'DRAFT' ? (
                                                        <p>Draft exams are only visible to admins. Candidates cannot access them.</p>
                                                    ) : form.status === 'PUBLISHED' ? (
                                                        <p>Published exams are available to candidates and can be taken immediately.</p>
                                                    ) : (
                                                        <p>Archived exams are hidden from candidates and cannot be taken.</p>
                                                    )}
                                                </div>
                                            </div>

                                        </div>
                                    </div>


                                    {/* Mobile Action Buttons */}
                                    <div className="flex flex-col sm:hidden gap-3 pt-4 border-t">
                                        <div className="grid grid-cols-2 gap-3">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => router.push('/dashboard/exams')}
                                                className="w-full"
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                type="submit"
                                                disabled={loading}
                                                className="bg-blue-600 hover:bg-blue-700 w-full"
                                            >
                                                {loading ? (
                                                    <>
                                                        <RefreshCw className="animate-spin h-4 w-4 mr-2" />
                                                        Saving
                                                    </>
                                                ) : (
                                                    <>
                                                        <Plus className="h-4 w-4 mr-2" />
                                                        Create
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar Column */}
                    <div className="space-y-6">
                        {/* Quick Tips Card */}
                        <Card className="shadow-none sm:shadow-sm">
                            <CardHeader className="px-4 sm:px-6 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <HelpCircle className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">Quick Tips</CardTitle>
                                        <CardDescription className="text-sm">
                                            Best practices for exam creation
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="px-4 sm:px-6 space-y-4">
                                <div className="space-y-3">
                                    <div className="flex items-start gap-3">
                                        <div className="h-2 w-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-medium">Clear Titles:</span> Use descriptive titles that help candidates identify the exam.
                                        </p>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="h-2 w-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-medium">Time Allocation:</span> Allocate enough time for reading questions and answering.
                                        </p>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="h-2 w-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-medium">Reasonable Passing:</span> Set passing scores that match skill level expectations.
                                        </p>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="h-2 w-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-medium">Multiple Attempts:</span> Allow retakes for learning purposes, but limit abuse.
                                        </p>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="h-2 w-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                                        <p className="text-sm text-gray-700">
                                            <span className="font-medium">Question Limits:</span> Set reasonable limits on the number of questions per exam.
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Rich Text Guide Card */}
                        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                            <CardHeader className="px-4 sm:px-6 pb-4">
                                <CardTitle className="text-blue-800 text-lg">Rich Text Guide</CardTitle>
                                <CardDescription className="text-blue-600">
                                    Make your descriptions engaging
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="px-4 sm:px-6">
                                <div className="space-y-3">
                                    <div className="flex items-start gap-3">
                                        <div className="p-1.5 bg-white rounded-md shadow-sm">
                                            <div className="h-3 w-6 bg-blue-500 rounded-sm"></div>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Headings & Structure</p>
                                            <p className="text-xs text-blue-700">Use headings to organize exam instructions</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="p-1.5 bg-white rounded-md shadow-sm">
                                            <div className="flex gap-1">
                                                <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
                                                <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
                                                <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Bullet Points</p>
                                            <p className="text-xs text-blue-700">List important rules and requirements</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="p-1.5 bg-white rounded-md shadow-sm">
                                            <div className="h-3 w-12 bg-blue-500 rounded"></div>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Bold Text</p>
                                            <p className="text-xs text-blue-700">Emphasize critical information</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <div className="p-1.5 bg-white rounded-md shadow-sm">
                                            <div className="h-3 w-8 bg-blue-500 rounded"></div>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-blue-800">Links</p>
                                            <p className="text-xs text-blue-700">Reference external resources</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Next Steps Card */}
                        <Card className="border-0 sm:border shadow-none sm:shadow-sm">
                            <CardHeader className="px-4 sm:px-6 pb-4">
                                <CardTitle className="text-lg">What's Next?</CardTitle>
                            </CardHeader>
                            <CardContent className="px-4 sm:px-6 space-y-3">
                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                                        <span className="text-blue-600 font-bold">1</span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium">Create Exam</p>
                                        <p className="text-xs text-gray-600">Fill in basic details</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3">
                                    <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                                        <span className="text-gray-400 font-bold">2</span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-400">Add Questions</p>
                                        <p className="text-xs text-gray-500">Create or import questions</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3">
                                    <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                                        <span className="text-gray-400 font-bold">3</span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-400">Preview & Publish</p>
                                        <p className="text-xs text-gray-500">Review and make live</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Bottom Navigation for Mobile */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-3 sm:hidden">
                <div className="flex justify-between items-center">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.push('/dashboard/exams')}
                        className="flex-1 mr-2"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form="create-exam-form"
                        disabled={loading}
                        className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                        {loading ? (
                            <>
                                <RefreshCw className="animate-spin h-4 w-4 mr-2" />
                                Creating...
                            </>
                        ) : (
                            <>
                                <Plus className="h-4 w-4 mr-2" />
                                Create Exam
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}