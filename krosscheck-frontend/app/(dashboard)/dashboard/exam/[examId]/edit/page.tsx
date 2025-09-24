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
import { AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

interface ExamForm {
  title: string
  description: string
  duration: number
  passingScore: number
  maxAttempts: number
  status: 'DRAFT' | 'PUBLISHED'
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

  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Fetch exam data on mount
  useEffect(() => {
    if (!activeOrg || !examId) return

    const fetchExam = async () => {
      try {
        const exam: Exam = await examsService.getOne(activeOrg.id, examId)
        setForm({
          title: exam.title,
          description: exam.description,
          duration: exam.duration,
          passingScore: exam.passingScore,
          maxAttempts: exam.maxAttempts,
          status: exam.status as 'DRAFT' | 'PUBLISHED',
        })
      } catch (err: any) {
        toast({
          title: "Error fetching exam",
          description: err.response?.data?.message || 'Failed to load exam data',
          variant: 'destructive',
        })
      } finally {
        setFetching(false)
      }
    }

    fetchExam()
  }, [activeOrg, examId])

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
      setForm(prev => ({ ...prev, [name]: value as 'DRAFT' | 'PUBLISHED' }))
    } else {
      setForm(prev => ({ ...prev, [name]: value }))
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    if (!form.title.trim()) newErrors.title = 'Title is required'
    if (!form.description.replace(/<[^>]*>/g, '').trim()) newErrors.description = 'Description is required'
    if (form.duration < 1) newErrors.duration = 'Duration must be at least 1 minute'
    if (form.passingScore < 0 || form.passingScore > 100) newErrors.passingScore = 'Passing score must be between 0 and 100'
    if (form.maxAttempts < 1) newErrors.maxAttempts = 'Maximum attempts must be at least 1'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrg || !examId) return
    if (!validateForm()) return

    setLoading(true)
    try {
      await examsService.update(activeOrg.id, examId, form)
      toast({ title: 'Exam updated', description: 'Your exam has been successfully updated.' })
      router.push('/dashboard/exams')
    } catch (err: any) {
      toast({
        title: 'Error updating exam',
        description: err.response?.data?.message || 'Failed to update exam',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  if (fetching) return <p>Loading exam data...</p>

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/exams">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Edit Exam</h1>
          <p className="text-gray-600 mt-1">Update your exam details below.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Exam Details</CardTitle>
          <CardDescription>Modify the basic information for this exam.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Exam Title *</Label>
              <Input
                id="title"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter exam title"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" /> {errors.title}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <RichTextEditor value={form.description} onChange={handleDescriptionChange} placeholder="Exam description..." error={!!errors.description} />
              {errors.description && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" /> {errors.description}
                </p>
              )}
            </div>

            {/* Duration, Score, Attempts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input id="duration" name="duration" type="number" value={form.duration} onChange={handleChange} min={1} className={errors.duration ? 'border-red-500' : ''} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="passingScore">Passing Score (%) *</Label>
                <Input id="passingScore" name="passingScore" type="number" value={form.passingScore} onChange={handleChange} min={0} max={100} className={errors.passingScore ? 'border-red-500' : ''} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxAttempts">Maximum Attempts *</Label>
                <Input id="maxAttempts" name="maxAttempts" type="number" value={form.maxAttempts} onChange={handleChange} min={1} className={errors.maxAttempts ? 'border-red-500' : ''} />
              </div>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={form.status} onValueChange={(value) => handleSelectChange('status', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-4 pt-4">
              <Link href="/dashboard/exams">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
              <Button type="submit" disabled={loading}>
                {loading ? <><RefreshCw className="animate-spin h-4 w-4 mr-2" /> Updating...</> : 'Update Exam'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
