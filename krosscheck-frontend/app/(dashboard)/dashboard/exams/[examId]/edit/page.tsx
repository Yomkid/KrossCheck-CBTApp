'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { examsService, Exam } from '@/lib/services/exams.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { 
  AlertCircle, 
  RefreshCw, 
  ArrowLeft, 
  Save,
  Clock,
  Target,
  Repeat,
  Globe,
  Eye,
  EyeOff,
  Shield,
  BookOpen,
  AlertTriangle
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

interface ExamForm {
  title: string
  description: string
  duration: number
  passingScore: number
  maxAttempts: number
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
}

export default function EditExamPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const params = useParams()

  // Safely get examId
  const examId = Array.isArray(params.examId) ? params.examId[0] : params.examId

  const [form, setForm] = useState<ExamForm>({
    title: '',
    description: '',
    duration: 60,
    passingScore: 70,
    maxAttempts: 3,
    status: 'DRAFT',
  })

  const [originalForm, setOriginalForm] = useState<ExamForm | null>(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Check for changes
  const hasChanges = originalForm && JSON.stringify(form) !== JSON.stringify(originalForm)

  // Fetch exam data on mount
  useEffect(() => {
    if (!examId) {
      setFetching(false)
      toast({
        title: "Error",
        description: "Exam ID not found",
        variant: 'destructive',
      })
      router.push('/dashboard/exams')
      return
    }

    const fetchExam = async () => {
      try {
        // ✅ FIX: Use safeGetOne which handles both org and public routes
        const exam: Exam = await examsService.safeGetOne(examId, activeOrg?.id)
        
        const examForm: ExamForm = {
          title: exam.title,
          description: exam.description,
          duration: exam.duration,
          passingScore: exam.passingScore,
          maxAttempts: exam.maxAttempts,
          status: exam.status as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
        }
        
        setForm(examForm)
        setOriginalForm(examForm)
        
      } catch (err: any) {
        console.error('Fetch exam error:', err)
        toast({
          title: "Error fetching exam",
          description: err.response?.data?.message || 'Failed to load exam data',
          variant: 'destructive',
        })
        router.push('/dashboard/exams')
      } finally {
        setFetching(false)
      }
    }

    fetchExam()
  }, [examId, activeOrg?.id])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm(prev => ({
      ...prev,
      [name]: ['duration', 'passingScore', 'maxAttempts'].includes(name) ? Number(value) : value,
    }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  const handleDescriptionChange = (description: string) => {
    setForm(prev => ({ ...prev, description }))
    if (errors.description) setErrors(prev => ({ ...prev, description: '' }))
  }

  const handleSelectChange = (name: string, value: string) => {
    if (name === 'status') {
      setForm(prev => ({ ...prev, [name]: value as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' }))
    } else {
      setForm(prev => ({ ...prev, [name]: value }))
    }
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
    
    if (form.duration < 1 || form.duration > 480) {
      newErrors.duration = 'Duration must be between 1 and 480 minutes'
    }
    
    if (form.passingScore < 0 || form.passingScore > 100) {
      newErrors.passingScore = 'Passing score must be between 0 and 100'
    }
    
    if (form.maxAttempts < 1 || form.maxAttempts > 50) {
      newErrors.maxAttempts = 'Maximum attempts must be between 1 and 50'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!activeOrg?.id || !examId) {
      toast({
        title: "Error",
        description: "Organization or exam ID not found",
        variant: 'destructive',
      })
      return
    }
    
    if (!validateForm()) return

    setLoading(true)
    try {
      // ✅ FIX: Correct parameter order - update(examId, orgId, dto)
      await examsService.update(examId, activeOrg.id, form)
      
      toast({ 
        title: 'Exam updated successfully', 
        description: 'Your exam has been updated.',
      })
      
      // Update original form to reflect changes
      setOriginalForm(form)
      
      // Optionally redirect after delay
      setTimeout(() => {
        router.push(`/dashboard/exams/${examId}`)
      }, 1500)
      
    } catch (err: any) {
      console.error('Update error:', err)
      toast({
        title: 'Error updating exam',
        description: err.response?.data?.message || 'Failed to update exam. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    if (originalForm) {
      setForm(originalForm)
      setErrors({})
    }
  }

  if (fetching) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="h-16 w-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-pulse"></div>
            <RefreshCw className="h-12 w-12 animate-spin text-white absolute top-2 left-2" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Loading Exam</h3>
            <p className="text-sm text-gray-500">Fetching exam details...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Sticky Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push(`/dashboard/exams/${examId}`)}
                className="rounded-full hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Edit Exam</h1>
                <p className="text-sm text-gray-600 mt-1">Update exam details and settings</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {hasChanges && (
                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="text-gray-600"
                >
                  Reset Changes
                </Button>
              )}
              <Button
                type="submit"
                form="edit-exam-form"
                disabled={loading || !hasChanges}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-8">
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Basic Information</CardTitle>
                    <CardDescription>Core details about your exam</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form id="edit-exam-form" onSubmit={handleSubmit} className="space-y-6">
                  {/* Title */}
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
                      className={`text-sm ${errors.title ? 'border-red-500' : ''}`}
                    />
                    {errors.title && (
                      <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-2 rounded-md">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                        {errors.title}
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="description" className="text-sm font-medium">
                        Description *
                      </Label>
                      <span className="text-xs text-gray-500">
                        {form.description.replace(/<[^>]*>/g, '').length}/2000 chars
                      </span>
                    </div>
                    <div className="min-h-[200px]">
                      <RichTextEditor 
                        value={form.description} 
                        onChange={handleDescriptionChange} 
                        placeholder="Describe the purpose, scope, and instructions for this exam..."
                        error={!!errors.description}
                        className="min-h-[150px]"
                      />
                    </div>
                    {errors.description && (
                      <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-2 rounded-md">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                        {errors.description}
                      </div>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Shield className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Exam Settings</CardTitle>
                    <CardDescription>Configure timing, scoring, and attempts</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                      className={errors.duration ? 'border-red-500' : ''}
                    />
                    {errors.duration && (
                      <p className="text-xs text-red-500">{errors.duration}</p>
                    )}
                    <p className="text-xs text-gray-500">1-480 minutes (8 hours max)</p>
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
                        className={`pr-10 ${errors.passingScore ? 'border-red-500' : ''}`}
                      />
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                        %
                      </span>
                    </div>
                    {errors.passingScore && (
                      <p className="text-xs text-red-500">{errors.passingScore}</p>
                    )}
                    <p className="text-xs text-gray-500">0-100%</p>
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
                      max={50}
                      className={errors.maxAttempts ? 'border-red-500' : ''}
                    />
                    {errors.maxAttempts && (
                      <p className="text-xs text-red-500">{errors.maxAttempts}</p>
                    )}
                    <p className="text-xs text-gray-500">1-50 attempts</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Globe className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Publication Status</CardTitle>
                    <CardDescription>Control exam visibility</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="status" className="text-sm font-medium">
                      Exam Status
                    </Label>
                    <Select 
                      value={form.status} 
                      onValueChange={(value) => handleSelectChange('status', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DRAFT">
                          <div className="flex items-center gap-2">
                            <EyeOff className="h-4 w-4 text-yellow-600" />
                            <span>Draft</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="PUBLISHED">
                          <div className="flex items-center gap-2">
                            <Eye className="h-4 w-4 text-green-600" />
                            <span>Published</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="ARCHIVED">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-gray-600" />
                            <span>Archived</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Status Info */}
                  <div className={`p-4 rounded-lg text-sm ${
                    form.status === 'DRAFT' 
                      ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                      : form.status === 'PUBLISHED'
                      ? 'bg-green-50 text-green-800 border border-green-200'
                      : 'bg-gray-50 text-gray-800 border border-gray-200'
                  }`}>
                    <div className="flex items-start gap-3">
                      {form.status === 'DRAFT' ? (
                        <>
                          <EyeOff className="h-5 w-5 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium">Draft Mode</p>
                            <p>Only administrators can view this exam. Candidates cannot access it.</p>
                          </div>
                        </>
                      ) : form.status === 'PUBLISHED' ? (
                        <>
                          <Eye className="h-5 w-5 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium">Published</p>
                            <p>Exam is available to candidates and can be taken immediately.</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <Shield className="h-5 w-5 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium">Archived</p>
                            <p>Exam is hidden from candidates. No new attempts can be started.</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  type="submit"
                  form="edit-exam-form"
                  disabled={loading || !hasChanges}
                  className="w-full justify-start"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => router.push(`/dashboard/exams/${examId}`)}
                  className="w-full justify-start"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Exam
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => router.push(`/dashboard/exams/${examId}/questions`)}
                  className="w-full justify-start"
                >
                  <BookOpen className="h-4 w-4 mr-2" />
                  Manage Questions
                </Button>
              </CardContent>
            </Card>

            {/* Changes Preview */}
            {hasChanges && originalForm && (
              <Card className="border-0 shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    Changes Preview
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    {form.title !== originalForm.title && (
                      <div className="text-sm">
                        <p className="font-medium text-gray-700">Title:</p>
                        <p className="text-gray-600 line-through">{originalForm.title}</p>
                        <p className="text-blue-600">{form.title}</p>
                      </div>
                    )}
                    
                    {form.status !== originalForm.status && (
                      <div className="text-sm">
                        <p className="font-medium text-gray-700">Status:</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {originalForm.status}
                          </Badge>
                          <span className="text-gray-400">→</span>
                          <Badge variant="outline" className="text-xs">
                            {form.status}
                          </Badge>
                        </div>
                      </div>
                    )}
                    
                    {form.duration !== originalForm.duration && (
                      <div className="text-sm">
                        <p className="font-medium text-gray-700">Duration:</p>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-600">{originalForm.duration} min</span>
                          <span className="text-gray-400">→</span>
                          <span className="text-blue-600">{form.duration} min</span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Validation Summary */}
            {Object.keys(errors).length > 0 && (
              <Card className="border-0 shadow-sm bg-red-50 border-red-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-red-800">
                    <AlertCircle className="h-5 w-5" />
                    Validation Issues
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(errors).map(([field, message]) => (
                      <div key={field} className="text-sm text-red-700 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>{message}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Form Status */}
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg">Form Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Changes Made</span>
                    <span className={hasChanges ? "font-medium text-blue-600" : "text-gray-500"}>
                      {hasChanges ? "Yes" : "No"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Validation</span>
                    <span className={Object.keys(errors).length === 0 ? "font-medium text-green-600" : "font-medium text-red-600"}>
                      {Object.keys(errors).length === 0 ? "Valid" : `${Object.keys(errors).length} errors`}
                    </span>
                  </div>
                </div>
                
                {!hasChanges && (
                  <div className="text-sm text-gray-500 text-center p-2 bg-gray-50 rounded">
                    Make changes to enable save button
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

// Add Badge component if not imported
const Badge = ({ variant = 'outline', className = '', children }: { variant?: 'outline'; className?: string; children: React.ReactNode }) => {
  const baseStyles = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors"
  const variantStyles = {
    outline: "border border-gray-300 bg-transparent text-gray-800",
  }
  
  return (
    <span className={`${baseStyles} ${variantStyles[variant]} ${className}`}>
      {children}
    </span>
  )
}