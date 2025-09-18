'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { examsService } from '@/lib/services/exams.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { AlertCircle, RefreshCw, ArrowLeft, Plus } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

interface CreateExamForm {
    title: string
    description: string
    duration: number
    passingScore: number
    maxAttempts: number
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}


export default function CreateExamPage() {
    const { org: activeOrg } = useAuth()
    const { toast } = useToast()

    const [form, setForm] = useState<CreateExamForm>({
        title: '',
        description: '',
        duration: 60,
        passingScore: 70,
        maxAttempts: 3,
        status: 'DRAFT',
    })

    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setForm(prev => ({
            ...prev,
            [name]: name === 'duration' || name === 'passingScore' || name === 'maxAttempts' ? Number(value) : value
        }))
        // Clear error when field is edited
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

        // Strip HTML tags to check if description has actual content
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
            await examsService.create(activeOrg.id, form)

            toast({
                title: "Exam created successfully",
                description: "Your exam has been created and is ready for questions.",
            })

            // Reset form
            setForm({
                title: '',
                description: '',
                duration: 60,
                passingScore: 70,
                maxAttempts: 3,
                status: 'DRAFT',
            })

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
        <div className="container max-w-4xl mx-auto p-6 space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/dashboard/exams">
                    <Button variant="outline" size="icon">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Create New Exam</h1>
                    <p className="text-gray-600 mt-1">Set up a new examination for your organization</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Exam Details</CardTitle>
                    <CardDescription>
                        Fill in the basic information for your new exam. You can add questions after creation.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Exam Title *</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="Enter exam title"
                                    className={errors.title ? "border-red-500" : ""}
                                />
                                {errors.title && (
                                    <p className="text-sm text-red-500 flex items-center gap-1">
                                        <AlertCircle className="h-4 w-4" />
                                        {errors.title}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="description">Description *</Label>
                                <RichTextEditor
                                    value={form.description}
                                    onChange={handleDescriptionChange}
                                    placeholder="Describe the purpose and content of this exam..."
                                    error={!!errors.description}
                                />
                                {errors.description && (
                                    <p className="text-sm text-red-500 flex items-center gap-1">
                                        <AlertCircle className="h-4 w-4" />
                                        {errors.description}
                                    </p>
                                )}
                                <p className="text-sm text-gray-500">This will be visible to candidates taking the exam.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="duration">Duration (minutes) *</Label>
                                    <Input
                                        id="duration"
                                        name="duration"
                                        type="number"
                                        value={form.duration}
                                        onChange={handleChange}
                                        min={1}
                                        className={errors.duration ? "border-red-500" : ""}
                                    />
                                    {errors.duration && (
                                        <p className="text-sm text-red-500 flex items-center gap-1">
                                            <AlertCircle className="h-4 w-4" />
                                            {errors.duration}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="passingScore">Passing Score (%) *</Label>
                                    <Input
                                        id="passingScore"
                                        name="passingScore"
                                        type="number"
                                        value={form.passingScore}
                                        onChange={handleChange}
                                        min={0}
                                        max={100}
                                        className={errors.passingScore ? "border-red-500" : ""}
                                    />
                                    {errors.passingScore && (
                                        <p className="text-sm text-red-500 flex items-center gap-1">
                                            <AlertCircle className="h-4 w-4" />
                                            {errors.passingScore}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="maxAttempts">Maximum Attempts *</Label>
                                    <Input
                                        id="maxAttempts"
                                        name="maxAttempts"
                                        type="number"
                                        value={form.maxAttempts}
                                        onChange={handleChange}
                                        min={1}
                                        className={errors.maxAttempts ? "border-red-500" : ""}
                                    />
                                    {errors.maxAttempts && (
                                        <p className="text-sm text-red-500 flex items-center gap-1">
                                            <AlertCircle className="h-4 w-4" />
                                            {errors.maxAttempts}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="status">Status</Label>

                                <Select
                                    value={form.status || "DRAFT"}
                                    onValueChange={(val) => handleSelectChange('status', val)}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="DRAFT">Draft</SelectItem>
                                        <SelectItem value="PUBLISHED">Published</SelectItem>
                                        <SelectItem value="ARCHIVED">Archived</SelectItem>
                                    </SelectContent>
                                </Select>

                                <p className="text-sm text-gray-500">
                                    {form.status === 'DRAFT'
                                        ? 'Draft exams are not visible to candidates.'
                                        : 'Published exams are available to candidates.'}
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-4 pt-4">
                            <Link href="/dashboard/exams">
                                <Button type="button" variant="outline">
                                    Cancel
                                </Button>
                            </Link>
                            <Button type="submit" disabled={loading} className="min-w-32">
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
                    </form>
                </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="bg-blue-50 border-blue-200">
                <CardHeader className="pb-3">
                    <CardTitle className="text-blue-800 text-lg">Rich Text Features</CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-2 text-sm text-blue-700">
                        <li className="flex items-start gap-2">
                            <div className="h-2 w-2 bg-blue-500 rounded-full mt-2"></div>
                            <span>Use headers, bold, italic, and underline for emphasis</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="h-2 w-2 bg-blue-500 rounded-full mt-2"></div>
                            <span>Create ordered and unordered lists for instructions</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="h-2 w-2 bg-blue-500 rounded-full mt-2"></div>
                            <span>Add blockquotes for important notes or warnings</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <div className="h-2 w-2 bg-blue-500 rounded-full mt-2"></div>
                            <span>Insert links to external resources or references</span>
                        </li>
                    </ul>
                </CardContent>
            </Card>
        </div>
    )
}