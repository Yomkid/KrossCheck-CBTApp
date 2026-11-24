'use client'

import React, { useState } from 'react'
import { AxiosError } from 'axios'
import { Upload, FileText, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/use-toast'
import { pastQuestionsService } from '@/lib/services/past-questions.service'
import { PastQuestionSemester, PastQuestionSubmission } from '@/types/past-question'

interface UploadPastQuestionModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const initialForm: PastQuestionSubmission = {
  title: '',
  description: '',
  institution: 'Federal Polytechnic Ilaro',
  school: '',
  department: '',
  programme: '',
  level: '',
  semester: undefined,
  courseCode: '',
  courseTitle: '',
  academicSession: '',
  examinationYear: new Date().getFullYear(),
  examinationType: 'Examination',
  tags: [],
}

export function UploadPastQuestionModal({
  isOpen,
  onClose,
  onSuccess,
}: UploadPastQuestionModalProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState<PastQuestionSubmission>(initialForm)
  const [file, setFile] = useState<File | null>(null)

  const set = (
    key: keyof PastQuestionSubmission,
    value: string | number | string[] | PastQuestionSemester | undefined
  ) => setForm((current) => ({ ...current, [key]: value }))

  const close = () => {
    if (loading) return
    setForm(initialForm)
    setFile(null)
    onClose()
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!file) return
    setLoading(true)
    try {
      await pastQuestionsService.createPastQuestion(form, file)
      toast({
        title: 'Past question submitted',
        description: 'It will appear in the library after review.',
      })
      onSuccess()
      setForm(initialForm)
      setFile(null)
      onClose()
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? error.response?.data?.message || error.message
          : 'Unable to submit the past question'
      toast({ title: 'Submission failed', description: String(message), variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Upload className="h-6 w-6 text-blue-600" />
            Submit a past question
          </DialogTitle>
          <DialogDescription>
            PDF files are reviewed before publication. Enter the details exactly as they appear on
            the paper.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div className="rounded-xl border-2 border-dashed p-5 text-center">
            {file ? (
              <div className="flex items-center justify-between gap-4 text-left">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-9 w-9 shrink-0 text-red-500" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => setFile(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Label htmlFor="past-question-file" className="block cursor-pointer space-y-2">
                <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
                <span className="block font-medium">Choose a PDF file</span>
                <span className="block text-sm text-muted-foreground">Maximum size: 15 MB</span>
                <Input
                  id="past-question-file"
                  className="sr-only"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => {
                    const selected = e.target.files?.[0]
                    if (selected && selected.size <= 15 * 1024 * 1024) setFile(selected)
                    else if (selected)
                      toast({
                        title: 'File too large',
                        description: 'Choose a PDF not larger than 15 MB.',
                        variant: 'destructive',
                      })
                  }}
                />
              </Label>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title" required>
              <Input
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="MTH 111 First Semester Examination"
                required
              />
            </Field>
            <Field label="Institution" required>
              <Input
                value={form.institution}
                onChange={(e) => set('institution', e.target.value)}
                required
              />
            </Field>
            <Field label="Course code" required>
              <Input
                value={form.courseCode}
                onChange={(e) => set('courseCode', e.target.value.toUpperCase())}
                placeholder="MTH 111"
                required
              />
            </Field>
            <Field label="Course title" required>
              <Input
                value={form.courseTitle}
                onChange={(e) => set('courseTitle', e.target.value)}
                placeholder="General Mathematics I"
                required
              />
            </Field>
            <Field label="School/Faculty">
              <Input
                value={form.school}
                onChange={(e) => set('school', e.target.value)}
                placeholder="School of Engineering"
              />
            </Field>
            <Field label="Department">
              <Input
                value={form.department}
                onChange={(e) => set('department', e.target.value)}
                placeholder="Computer Engineering"
              />
            </Field>
            <Field label="Programme">
              <Input
                value={form.programme}
                onChange={(e) => set('programme', e.target.value)}
                placeholder="ND or HND"
              />
            </Field>
            <Field label="Level">
              <Input
                value={form.level}
                onChange={(e) => set('level', e.target.value)}
                placeholder="ND I"
              />
            </Field>
            <Field label="Semester">
              <Select
                value={form.semester}
                onValueChange={(value) => set('semester', value as PastQuestionSemester)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select semester" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FIRST">First semester</SelectItem>
                  <SelectItem value="SECOND">Second semester</SelectItem>
                  <SelectItem value="THIRD">Third semester</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Examination year" required>
              <Input
                type="number"
                min={1950}
                max={new Date().getFullYear() + 1}
                value={form.examinationYear}
                onChange={(e) => set('examinationYear', Number(e.target.value))}
                required
              />
            </Field>
            <Field label="Academic session">
              <Input
                value={form.academicSession}
                onChange={(e) => set('academicSession', e.target.value)}
                placeholder="2025/2026"
              />
            </Field>
            <Field label="Examination type">
              <Input
                value={form.examinationType}
                onChange={(e) => set('examinationType', e.target.value)}
                placeholder="Examination, test or mock"
              />
            </Field>
          </div>

          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Optional information about the paper"
              rows={3}
            />
          </Field>
          <Field label="Tags">
            <Input
              value={form.tags.join(', ')}
              onChange={(e) =>
                set(
                  'tags',
                  e.target.value
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean)
                )
              }
              placeholder="calculus, first semester, ND1"
            />
            <p className="text-xs text-muted-foreground">Separate tags with commas.</p>
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !file}>
              {loading ? 'Submitting…' : 'Submit for review'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required ? ' *' : ''}
      </Label>
      {children}
    </div>
  )
}
