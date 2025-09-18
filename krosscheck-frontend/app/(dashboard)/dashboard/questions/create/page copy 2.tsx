'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { questionsService, Question } from '@/lib/services/questions.service'
import { Input } from '@/components/ui/input'
import { EditorJSEditor } from '@/components/ui/editorjs/editorjs-editor'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { Plus, Trash, Check, X } from 'lucide-react'
import { FileUpload } from '@/components/ui/file-upload'
import DOMPurify from 'dompurify'
import type { OutputData } from '@editorjs/editorjs'

// ----------------------
// Types
// ----------------------

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED'
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

interface Option {
  key: string
  value: string
  image?: string
}

// ----------------------
// Helpers
// ----------------------

const parseEditor = (value?: unknown): OutputData | undefined => {
  if (!value) return undefined
  if (typeof value === 'string') {
    try { return JSON.parse(value) as OutputData } catch { return undefined }
  }
  return value as OutputData
}

const isEditorEmpty = (data?: OutputData) => {
  if (!data || !Array.isArray(data.blocks) || data.blocks.length === 0) return true
  return data.blocks.every((b: any) => {
    if (b?.type === 'image' && b?.data?.url) return false
    if (b?.type === 'table' && b?.data?.content?.length) return false
    if (b?.type === 'code' && b?.data?.code?.trim()) return false
    const text: string | undefined = b?.data?.text
    if (typeof text === 'string') {
      const plain = text.replace(/<[^>]*>/g, '').trim()
      if (plain.length > 0) return false
    }
    return true
  })
}

// ----------------------
// Component
// ----------------------

export default function QuestionFormPage() {
  const { org: activeOrg } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const questionId = searchParams.get('id')
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [question, setQuestion] = useState<Partial<Question>>({})
  const [questionText, setQuestionText] = useState<OutputData | undefined>()
  const [explanation, setExplanation] = useState<OutputData | undefined>()
  const [options, setOptions] = useState<Option[]>([])
  const [correctAnswer, setCorrectAnswer] = useState<string>('')
  const [type, setType] = useState<QuestionType>('MULTIPLE_CHOICE')
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM')

  // Fetch existing question if editing
  useEffect(() => {
    if (!activeOrg?.id || !questionId) return
    setLoading(true)
    questionsService
      .getOne(activeOrg.id, questionId)
      .then((q) => {
        setQuestion(q)
        setType((q.type as QuestionType) || 'MULTIPLE_CHOICE')
        setDifficulty((q.difficulty as Difficulty) || 'MEDIUM')
        setQuestionText(parseEditor((q as any).text))
        setExplanation(parseEditor((q as any).explanation))

        if (q.options) {
          const converted: Option[] = Object.entries(q.options).map(([key, value]) => ({
            key,
            value: typeof value === 'string' ? value : (value as any)?.value || '',
            image: typeof value === 'object' && (value as any)?.image ? (value as any).image : undefined,
          }))
          setOptions(converted)
          setCorrectAnswer(q.correctAnswer || '')
        }
      })
      .catch((err) => {
        toast({
          title: 'Failed to load question',
          description: err?.message || 'Please try again',
          variant: 'destructive',
        })
      })
      .finally(() => setLoading(false))
  }, [questionId, activeOrg?.id, toast])

  // Auto-generate options for TRUE/FALSE and baseline for MCQ
  useEffect(() => {
    if (type === 'TRUE_FALSE') {
      setOptions([
        { key: 'A', value: 'True' },
        { key: 'B', value: 'False' },
      ])
      if (!['A', 'B'].includes(correctAnswer)) setCorrectAnswer('')
      return
    }

    if (type === 'MULTIPLE_CHOICE' && options.length < 2) {
      setOptions([
        { key: 'A', value: '' },
        { key: 'B', value: '' },
      ])
    }
  }, [type])

  // Option handlers
  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => {
      const updated = [...prev]
      updated[index].value = value
      return updated
    })
  }

  const handleOptionImageUpload = (index: number, url: string) => {
    setOptions((prev) => {
      const updated = [...prev]
      updated[index].image = url
      return updated
    })
  }

  const addOption = () => {
    if (type !== 'MULTIPLE_CHOICE') return
    setOptions((prev) => [
      ...prev,
      { key: String.fromCharCode(65 + prev.length), value: '' },
    ])
  }

  const removeOption = (index: number) => {
    if (type !== 'MULTIPLE_CHOICE' || options.length <= 2) return
    const removedKey = options[index].key
    setOptions((prev) => prev.filter((_, i) => i !== index))
    if (correctAnswer === removedKey) setCorrectAnswer('')
  }

  // Submit
  const handleSubmit = async () => {
    if (!activeOrg?.id) return

    if (isEditorEmpty(questionText)) {
      toast({ title: 'Validation Error', description: 'Question text is required', variant: 'destructive' })
      return
    }

    if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE') {
      if (options.length < 2) {
        toast({ title: 'Validation Error', description: 'At least 2 options required', variant: 'destructive' })
        return
      }

      const emptyOptions = options.filter((opt) => !opt.value.trim())
      if (emptyOptions.length > 0) {
        toast({ title: 'Validation Error', description: 'All options must have text', variant: 'destructive' })
        return
      }

      if (!correctAnswer) {
        toast({ title: 'Validation Error', description: 'Select correct answer', variant: 'destructive' })
        return
      }
    }

    const sanitizedOptions =
      type !== 'OPEN_ENDED'
        ? Object.fromEntries(
            options.map((opt) => [
              opt.key,
              { value: DOMPurify.sanitize(opt.value), image: opt.image },
            ])
          )
        : undefined

    const dto = {
      text: JSON.stringify(questionText || { blocks: [] }),
      type,
      options: sanitizedOptions,
      correctAnswer: type !== 'OPEN_ENDED' ? correctAnswer : undefined,
      explanation: explanation ? JSON.stringify(explanation) : undefined,
      difficulty,
      tags: question.tags,
    }

    setLoading(true)
    try {
      if (questionId) {
        await questionsService.update(activeOrg.id, questionId, dto)
        toast({ title: 'Question updated', description: 'Question successfully updated.' })
      } else {
        await questionsService.create(activeOrg.id, dto)
        toast({ title: 'Question created', description: 'Question successfully created.' })
      }
      router.push('/dashboard/questions')
    } catch (err: any) {
      toast({
        title: questionId ? 'Update failed' : 'Create failed',
        description: err?.response?.data?.message || err?.message || 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>{questionId ? 'Edit Question' : 'Create New Question'}</CardTitle>
          <CardDescription>
            {questionId ? 'Update your question details' : 'Fill the form to create a new question'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Question Text */}
          <div className="space-y-2">
            <Label htmlFor="question-text">Question Text *</Label>
            {activeOrg ? (
              <EditorJSEditor
                value={questionText}
                onChange={setQuestionText}
                placeholder="Enter the question..."
                height={220}
              />
            ) : (
              <p className="text-gray-500 italic">Please select an organization to edit questions.</p>
            )}
          </div>

          {/* Type & Difficulty */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="question-type">Question Type</Label>
              <Select value={type} onValueChange={(val) => setType(val as QuestionType)}>
                <SelectTrigger>
                  <SelectValue>{type}</SelectValue>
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
              <Select value={difficulty} onValueChange={(val) => setDifficulty(val as Difficulty)}>
                <SelectTrigger>
                  <SelectValue>{difficulty}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EASY">Easy</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HARD">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Options */}
          {type !== 'OPEN_ENDED' && (
            <div className="space-y-3">
              <Label>Options *</Label>
              {options.map((opt, idx) => (
                <div key={`${opt.key}-${idx}`} className="flex gap-2 items-start">
                  <span className="w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 text-sm font-medium">
                    {opt.key}
                  </span>
                  <div className="flex-1 space-y-1">
                    <Input
                      placeholder={`Option ${opt.key}`}
                      value={opt.value}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                    />

                    <FileUpload
                              value={opt.image || ''}
                              onUpload={(url) => handleOptionImageUpload(idx, url)}
                              placeholder="Upload option image"                    />
                  </div>

                  <Button
                    type="button"
                    variant={correctAnswer === opt.key ? 'default' : 'outline'}
                    size="sm"
                    className="w-24 gap-2"
                    onClick={() => setCorrectAnswer(correctAnswer === opt.key ? '' : opt.key)}
                  >
                    {correctAnswer === opt.key ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                    {correctAnswer === opt.key ? 'Correct' : 'Mark'}
                  </Button>

                  {type === 'MULTIPLE_CHOICE' && options.length > 2 && (
                    <Button variant="destructive" size="sm" onClick={() => removeOption(idx)}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              {type === 'MULTIPLE_CHOICE' && (
                <Button variant="outline" size="sm" onClick={addOption}>
                  <Plus className="h-4 w-4 mr-2" /> Add Option
                </Button>
              )}
            </div>
          )}

          {/* Explanation */}
          <div className="space-y-2">
            <Label htmlFor="explanation">Explanation</Label>
            {activeOrg ? (
              <EditorJSEditor
                value={explanation}
                onChange={setExplanation}
                placeholder="Explain the answer..."
                height={180}
              />
            ) : (
              <p className="text-gray-500 italic">Please select an organization to edit explanation.</p>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags (comma separated)</Label>
            <Input
              placeholder="e.g., algebra, geometry, calculus"
              value={question.tags?.join(', ') || ''}
              onChange={(e) =>
                setQuestion({ ...question, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })
              }
            />
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <Button variant="outline" onClick={() => router.push('/dashboard/questions')}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading} className="min-w-[150px]">
              {loading ? 'Saving...' : questionId ? 'Update Question' : 'Create Question'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
