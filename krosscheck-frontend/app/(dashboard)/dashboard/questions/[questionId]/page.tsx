'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { questionsService, Question } from '@/lib/services/questions.service'
import { Input } from '@/components/ui/input'
import { EditorJSEditor } from '@/components/ui/editorjs/editorjs-editor'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/system/separator' // Fixed import path
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  Clock,
  Brain,
  Hash,
  FileText,
  Lightbulb,
  Settings as SettingsIcon,
  Target,
  Trash2,
  Check,
  Plus,
  AlertCircle,
  Sparkles,
  Tag as TagIcon,
  Zap,
  Shield
} from 'lucide-react'
import type { OutputData } from '@editorjs/editorjs'
import { PreviewModal } from '@/components/ui/question-preview-modal'

// ----------------------
// Types
// ----------------------

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED'
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

interface Option {
  key: string
  value: OutputData | undefined
}

// Extended Question type with additional fields from API
interface ExtendedQuestion extends Question {
  explanation?: string
  updatedAt?: string
  createdAt?: string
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

const getDifficultyColor = (diff: Difficulty) => {
  switch (diff) {
    case 'EASY': return 'text-green-600 bg-green-50 border-green-200'
    case 'MEDIUM': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    case 'HARD': return 'text-red-600 bg-red-50 border-red-200'
    default: return 'text-gray-600 bg-gray-50 border-gray-200'
  }
}

const getQuestionTypeIcon = (qType: QuestionType) => {
  switch (qType) {
    case 'MULTIPLE_CHOICE': return <Hash className="h-4 w-4" />
    case 'TRUE_FALSE': return <Brain className="h-4 w-4" />
    case 'OPEN_ENDED': return <FileText className="h-4 w-4" />
    default: return <FileText className="h-4 w-4" />
  }
}

// ----------------------
// Component
// ----------------------

export default function EditQuestionPage() {
  const { org: activeOrg } = useAuth()
  const router = useRouter()
  const params = useParams()
  const questionId = params.questionId as string
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [question, setQuestion] = useState<Partial<ExtendedQuestion>>({})
  const [questionText, setQuestionText] = useState<OutputData | undefined>()
  const [explanation, setExplanation] = useState<OutputData | undefined>()
  const [options, setOptions] = useState<Option[]>([])
  const [correctAnswer, setCorrectAnswer] = useState<string>('')
  const [type, setType] = useState<QuestionType>('MULTIPLE_CHOICE')
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM')
  const [activeTab, setActiveTab] = useState('question')
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [showPreview, setShowPreview] = useState(false)

  // Fetch existing question
  useEffect(() => {
    if (!activeOrg?.id || !questionId) return
    setLoading(true)
    questionsService
      .getOne(questionId, activeOrg.id)
      .then((q) => {
        setQuestion(q)
        setType((q.type as QuestionType) || 'MULTIPLE_CHOICE')
        setDifficulty((q.difficulty as Difficulty) || 'MEDIUM')
        setQuestionText(parseEditor(q.text))
        setExplanation(parseEditor(q.explanation))

        if (q.options) {
          const converted: Option[] = Object.entries(q.options).map(([key, value]) => ({
            key,
            value: parseEditor(value),
          }))
          setOptions(converted)
          // Handle both string and string[] for correctAnswer
          if (q.correctAnswer) {
            if (Array.isArray(q.correctAnswer)) {
              setCorrectAnswer(q.correctAnswer[0] || '')
            } else {
              setCorrectAnswer(q.correctAnswer)
            }
          }
        }
      })
      .catch((err) => {
        toast({
          title: 'Failed to load question',
          description: err?.message || 'Please try again',
          variant: 'destructive',
        })
        router.push('/dashboard/questions')
      })
      .finally(() => setLoading(false))
  }, [questionId, activeOrg?.id, toast, router])

  // Auto-generate options for TRUE/FALSE and baseline for MCQ
  useEffect(() => {
    if (type === 'TRUE_FALSE') {
      setOptions([
        { key: 'A', value: { blocks: [{ type: 'paragraph', data: { text: 'True' } }] } },
        { key: 'B', value: { blocks: [{ type: 'paragraph', data: { text: 'False' } }] } },
      ])
      if (!['A', 'B'].includes(correctAnswer)) setCorrectAnswer('')
      return
    }

    if (type === 'MULTIPLE_CHOICE' && options.length < 2) {
      setOptions([
        { key: 'A', value: undefined },
        { key: 'B', value: undefined },
      ])
    }
  }, [type, correctAnswer, options.length])

  // Option handlers
  const handleOptionChange = (index: number, data: OutputData | undefined) => {
    setOptions((prev) => {
      const updated = [...prev]
      updated[index].value = data
      return updated
    })
  }

  const addOption = () => {
    if (type !== 'MULTIPLE_CHOICE') return
    const newKey = String.fromCharCode(65 + options.length)
    setOptions((prev) => [
      ...prev,
      { key: newKey, value: undefined },
    ])
  }

  const removeOption = (index: number) => {
    if (type !== 'MULTIPLE_CHOICE' || options.length <= 2) return
    const removedKey = options[index].key
    setOptions((prev) => prev.filter((_, i) => i !== index))
    if (correctAnswer === removedKey) setCorrectAnswer('')
  }

  // Validation
  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (isEditorEmpty(questionText)) {
      errors.questionText = 'Question text is required'
    }

    if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE') {
      if (options.length < 2) {
        errors.options = 'At least 2 options required'
      }

      if (!correctAnswer) {
        errors.correctAnswer = 'Select correct answer'
      }

      // Check for empty options
      options.forEach((opt, index) => {
        if (isEditorEmpty(opt.value)) {
          errors[`option-${index}`] = `Option ${opt.key} is required`
        }
      })
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Submit
  const handleSubmit = async () => {
    if (!activeOrg?.id) {
      toast({
        title: 'Organization required',
        description: 'Please select an organization first',
        variant: 'destructive'
      })
      return
    }

    if (!validateForm()) {
      toast({ 
        title: 'Validation Error', 
        description: 'Please fix the errors in the form', 
        variant: 'destructive' 
      })
      return
    }

    const sanitizedOptions =
      type !== 'OPEN_ENDED'
        ? options.reduce((acc, opt) => ({
            ...acc,
            [opt.key]: JSON.stringify(opt.value || { blocks: [] })
          }), {} as Record<string, string>)
        : undefined

    const dto = {
      text: JSON.stringify(questionText || { blocks: [] }),
      type,
      options: sanitizedOptions,
      answer: type !== 'OPEN_ENDED' ? correctAnswer : undefined,
      explanation: explanation ? JSON.stringify(explanation) : undefined,
      difficulty,
      tags: question.tags || [],
    }

    setSaving(true)
    try {
      await questionsService.update(activeOrg.id, questionId, dto)
      toast({ 
        title: '✅ Question updated', 
        description: 'Question has been successfully updated.' 
      })
      router.push('/dashboard/questions')
    } catch (err: any) {
      toast({
        title: 'Update failed',
        description: err?.response?.data?.message || err?.message || 'Something went wrong',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePreview = () => {
    if (validateForm()) {
      setShowPreview(true)
    } else {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form before previewing',
        variant: 'destructive'
      })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600">Loading question...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push('/dashboard/questions')}
                className="rounded-full hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Edit Question
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  Update question details and options
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={handlePreview}
                className="hidden sm:flex"
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard/questions')}
                className="hidden sm:flex"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={saving}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 min-w-[150px]"
              >
                {saving ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-pulse" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Update Question
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tabs - Now wrapping the entire content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Tabs List in Header */}
          <div className="mb-6">
            <TabsList className="h-12 bg-transparent p-0 gap-1">
              <TabsTrigger 
                value="question" 
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
              >
                <Brain className="h-4 w-4 mr-2" />
                Question
              </TabsTrigger>
              <TabsTrigger 
                value="options" 
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
                disabled={type === 'OPEN_ENDED'}
              >
                <Hash className="h-4 w-4 mr-2" />
                Options
                {type !== 'OPEN_ENDED' && (
                  <span className="ml-2 bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                    {options.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger 
                value="explanation" 
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
              >
                <Lightbulb className="h-4 w-4 mr-2" />
                Explanation
              </TabsTrigger>
              <TabsTrigger 
                value="settings" 
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg px-4 py-2"
              >
                <SettingsIcon className="h-4 w-4 mr-2" />
                Settings
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Question Content */}
              <TabsContent value="question" className="mt-0 space-y-6">
                <Card className="border-0 shadow-sm bg-white">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Brain className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Question Content</CardTitle>
                        <CardDescription>
                          Update your question text here
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium flex items-center gap-2">
                        Question Text *
                        {validationErrors.questionText && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Required
                          </Badge>
                        )}
                      </Label>
                      {activeOrg ? (
                        <div className="min-h-[220px]">
                          <EditorJSEditor
                            value={questionText}
                            onChange={setQuestionText}
                            placeholder="Enter your question here... You can add images, tables, code blocks, and formatting."
                            height={200}
                          />
                        </div>
                      ) : (
                        <div className="p-4 border border-dashed rounded-lg bg-gray-50 text-center">
                          <Shield className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-500">Please select an organization to edit questions</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Options Content */}
              <TabsContent value="options" className="mt-0">
                {type !== 'OPEN_ENDED' && (
                  <Card className="border-0 shadow-sm bg-white">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <Hash className="h-5 w-5 text-purple-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">Options</CardTitle>
                            <CardDescription>
                              Update answer choices and correct answer
                            </CardDescription>
                          </div>
                        </div>
                        {type === 'MULTIPLE_CHOICE' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={addOption}
                            className="rounded-full"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Option
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {validationErrors.options && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                          <p className="text-sm text-red-700 flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            {validationErrors.options}
                          </p>
                        </div>
                      )}
                      
                      <div className="space-y-4">
                        {options.map((opt, idx) => (
                          <div 
                            key={`${opt.key}-${idx}`} 
                            className={`border rounded-lg p-4 transition-all ${
                              correctAnswer === opt.key 
                                ? 'border-green-300 bg-green-50' 
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex gap-4 items-start">
                              {/* Option Label */}
                              <div className="flex-shrink-0">
                                <div className={`
                                  w-10 h-10 flex items-center justify-center rounded-lg text-lg font-bold
                                  ${correctAnswer === opt.key 
                                    ? 'bg-green-600 text-white' 
                                    : 'bg-gray-100 text-gray-700'
                                  }
                                `}>
                                  {opt.key}
                                </div>
                              </div>

                              {/* Option Editor */}
                              <div className="flex-1 min-w-0">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-sm font-medium">
                                      Option {opt.key}
                                      {validationErrors[`option-${idx}`] && (
                                        <span className="text-red-500 text-xs ml-2">
                                          Required
                                        </span>
                                      )}
                                    </Label>
                                    <div className="flex items-center gap-2">
                                      <Button
                                        type="button"
                                        variant={correctAnswer === opt.key ? "default" : "outline"}
                                        size="sm"
                                        className="h-8 gap-2"
                                        onClick={() => setCorrectAnswer(correctAnswer === opt.key ? '' : opt.key)}
                                      >
                                        {correctAnswer === opt.key ? (
                                          <>
                                            <Check className="h-4 w-4" />
                                            Correct
                                          </>
                                        ) : (
                                          <>
                                            <Target className="h-4 w-4" />
                                            Mark Correct
                                          </>
                                        )}
                                      </Button>

                                      {type === 'MULTIPLE_CHOICE' && options.length > 2 && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                          onClick={() => removeOption(idx)}
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                  
                                  <div className="min-h-[100px]">
                                    <EditorJSEditor
                                      value={opt.value}
                                      onChange={(data) => handleOptionChange(idx, data)}
                                      placeholder={`Enter option ${opt.key} text...`}
                                      height={100}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {type === 'MULTIPLE_CHOICE' && (
                        <div className="pt-4">
                          <Button
                            variant="outline"
                            onClick={addOption}
                            className="w-full"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Another Option
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Explanation Content */}
              <TabsContent value="explanation" className="mt-0">
                <Card className="border-0 shadow-sm bg-white">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Lightbulb className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Explanation (Optional)</CardTitle>
                        <CardDescription>
                          Update explanation for the correct answer
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="min-h-[180px]">
                      <EditorJSEditor
                        value={explanation}
                        onChange={setExplanation}
                        placeholder="Add explanation for the correct answer. This helps learners understand the concept better."
                        height={180}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Settings Content */}
              <TabsContent value="settings" className="mt-0">
                <Card className="border-0 shadow-sm bg-white">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <SettingsIcon className="h-5 w-5 text-gray-600" />
                      Question Settings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Question Type</Label>
                      <Select value={type} onValueChange={(val) => setType(val as QuestionType)}>
                        <SelectTrigger>
                          <div className="flex items-center gap-2">
                            {getQuestionTypeIcon(type as QuestionType)}
                            <span>{type?.replace('_', ' ')}</span>
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MULTIPLE_CHOICE">
                            <div className="flex items-center gap-2">
                              <Hash className="h-4 w-4" />
                              Multiple Choice
                            </div>
                          </SelectItem>
                          <SelectItem value="TRUE_FALSE">
                            <div className="flex items-center gap-2">
                              <Brain className="h-4 w-4" />
                              True / False
                            </div>
                          </SelectItem>
                          <SelectItem value="OPEN_ENDED">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4" />
                              Open Ended
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Difficulty Level</Label>
                      <Select value={difficulty} onValueChange={(val) => setDifficulty(val as Difficulty)}>
                        <SelectTrigger>
                          <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4" />
                            <span>{difficulty}</span>
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EASY">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-green-500"></div>
                              Easy
                            </div>
                          </SelectItem>
                          <SelectItem value="MEDIUM">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-yellow-500"></div>
                              Medium
                            </div>
                          </SelectItem>
                          <SelectItem value="HARD">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-red-500"></div>
                              Hard
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <p className={`text-xs px-2 py-1 rounded ${getDifficultyColor(difficulty)}`}>
                        {difficulty === 'EASY' && 'Suitable for beginners'}
                        {difficulty === 'MEDIUM' && 'Challenging for most learners'}
                        {difficulty === 'HARD' && 'Requires advanced knowledge'}
                      </p>
                    </div>

                    <Separator />

                    {/* Tags */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <TagIcon className="h-4 w-4" />
                        Tags
                      </Label>
                      <Input
                        placeholder="e.g., algebra, geometry, calculus"
                        value={question.tags?.join(', ') || ''}
                        onChange={(e) =>
                          setQuestion({ 
                            ...question, 
                            tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) 
                          })
                        }
                      />
                      <p className="text-xs text-gray-500">
                        Separate with commas. Tags help organize questions.
                      </p>
                    </div>

                    {/* Validation Summary */}
                    {Object.keys(validationErrors).length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <h4 className="text-sm font-medium text-red-800 mb-2 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          Issues to fix
                        </h4>
                        <ul className="text-sm text-red-700 space-y-1">
                          {Object.entries(validationErrors).map(([key, message]) => (
                            <li key={key} className="flex items-start gap-2">
                              <span className="h-1.5 w-1.5 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></span>
                              <span>{message}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions Card */}
              <Card className="border-0 shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    onClick={handleSubmit}
                    disabled={saving}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                  >
                    {saving ? (
                      <>
                        <Clock className="h-4 w-4 mr-2 animate-pulse" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Update Question
                      </>
                    )}
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={handlePreview}
                    className="w-full"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Preview Question
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => router.push('/dashboard/questions')}
                    className="w-full"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Questions
                  </Button>
                </CardContent>
              </Card>

              {/* Question Stats */}
              <Card className="border-0 shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="text-lg">Question Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Type</span>
                    <Badge variant="outline">
                      {getQuestionTypeIcon(type)}
                      <span className="ml-1">{type?.replace('_', ' ')}</span>
                    </Badge>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Difficulty</span>
                    <Badge variant="outline" className={getDifficultyColor(difficulty)}>
                      {difficulty}
                    </Badge>
                  </div>

                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Options</span>
                    <span className="font-medium">{type !== 'OPEN_ENDED' ? options.length : 'N/A'}</span>
                  </div>

                  {type !== 'OPEN_ENDED' && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Correct Answer</span>
                      <span className="font-medium">{correctAnswer || 'Not set'}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Tags</span>
                    <span className="font-medium">{question.tags?.length || 0}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Tips Card */}
              <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-white border-blue-100">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-blue-800">
                    <Sparkles className="h-5 w-5" />
                    Editing Tips
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <p className="text-sm text-blue-700 flex items-start gap-2">
                      <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Preview changes before saving</span>
                    </p>
                    <p className="text-sm text-blue-700 flex items-start gap-2">
                      <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Keep explanations clear and concise</span>
                    </p>
                    <p className="text-sm text-blue-700 flex items-start gap-2">
                      <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Verify correct answer is selected</span>
                    </p>
                    <p className="text-sm text-blue-700 flex items-start gap-2">
                      <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                      <span>Use tags to maintain organization</span>
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Version Info */}
              <Card className="border-0 shadow-sm bg-gray-50">
                <CardContent className="p-4">
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-medium">Last Updated</p>
                    <p>{question.updatedAt ? new Date(question.updatedAt).toLocaleDateString() : 'Unknown'}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Question ID: {questionId}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </Tabs>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <PreviewModal
          isOpen={showPreview}
          onClose={() => setShowPreview(false)}
          questionText={questionText}
          explanation={explanation}
          options={options}
          correctAnswer={correctAnswer}
          type={type}
          difficulty={difficulty}
          tags={question.tags}
        />
      )}

      {/* Mobile Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 lg:hidden">
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/questions')}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={saving}
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700"
          >
            {saving ? 'Saving...' : 'Update'}
          </Button>
        </div>
      </div>
    </div>
  )
}