'use client'

import { useState, useEffect, JSX } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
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
import { 
  Plus, 
  Trash, 
  Check, 
  X, 
  ArrowLeft,
  Save,
  Clock,
  Brain,
  FileText,
  Hash,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Lightbulb,
  Target,
  Tag as TagIcon,
  Zap,
  Shield,
  Eye,
  Settings as SettingsIcon
} from 'lucide-react'
import type { OutputData } from '@editorjs/editorjs'
import { Separator } from '@/components/system/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

// ----------------------
// Types
// ----------------------

type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_ENDED'
type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'

interface Option {
  key: string
  value: OutputData | undefined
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
// Preview Modal Component
// ----------------------

interface PreviewModalProps {
  isOpen: boolean
  onClose: () => void
  questionText: OutputData | undefined
  explanation: OutputData | undefined
  options: Option[]
  correctAnswer: string
  type: QuestionType
  difficulty: Difficulty
  tags: string[] | undefined
}

function PreviewModal({ 
  isOpen, 
  onClose, 
  questionText, 
  explanation, 
  options, 
  correctAnswer, 
  type, 
  difficulty,
  tags 
}: PreviewModalProps) {
  
  const renderEditorContent = (data: OutputData | undefined) => {
    if (!data || !data.blocks) return <p className="text-gray-500 italic">No content</p>
    
    return (
      <div className="space-y-4">
        {data.blocks.map((block: any, index: number) => {
          if (block.type === 'paragraph') {
            return (
              <p 
                key={index} 
                className="text-gray-700"
                dangerouslySetInnerHTML={{ __html: block.data?.text || '' }}
              />
            )
          }
          if (block.type === 'header') {
            const level = block.data?.level || 3
            const Tag = `h${level}` as keyof JSX.IntrinsicElements
            return (
              <Tag key={index} className={`font-bold ${level === 1 ? 'text-2xl' : level === 2 ? 'text-xl' : 'text-lg'}`}>
                {block.data?.text}
              </Tag>
            )
          }
          if (block.type === 'image') {
            return (
              <div key={index} className="my-4">
                <img 
                  src={block.data?.url} 
                  alt={block.data?.caption || 'Image'} 
                  className="max-w-full h-auto rounded-lg"
                />
                {block.data?.caption && (
                  <p className="text-sm text-gray-500 mt-2 text-center">{block.data.caption}</p>
                )}
              </div>
            )
          }
          if (block.type === 'code') {
            return (
              <pre key={index} className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                <code>{block.data?.code}</code>
              </pre>
            )
          }
          if (block.type === 'list') {
            const ListTag = block.data?.style === 'ordered' ? 'ol' : 'ul'
            return (
              <ListTag key={index} className={`ml-4 ${block.data?.style === 'ordered' ? 'list-decimal' : 'list-disc'}`}>
                {block.data?.items?.map((item: string, i: number) => (
                  <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
                ))}
              </ListTag>
            )
          }
          return null
        })}
      </div>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0">
        <div className="flex flex-col h-full">
          <DialogHeader className="px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-xl flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Question Preview
                </DialogTitle>
                <DialogDescription>
                  Preview how your question will appear to students
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={getDifficultyColor(difficulty)}>
                  {difficulty}
                </Badge>
                <Badge variant="outline">
                  {getQuestionTypeIcon(type)}
                  <span className="ml-1">{type.replace('_', ' ')}</span>
                </Badge>
              </div>
            </div>
          </DialogHeader>
          
          {/* Remove ScrollArea import and use simple div */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="space-y-6">
              {/* Question Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Question</h3>
                <div className="bg-gray-50 rounded-lg p-4 min-h-[100px]">
                  {renderEditorContent(questionText)}
                </div>
              </div>

              {/* Options Section */}
              {type !== 'OPEN_ENDED' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Options</h3>
                  <div className="space-y-3">
                    {options.map((opt, idx) => (
                      <div 
                        key={idx}
                        className={`border rounded-lg p-4 ${
                          correctAnswer === opt.key 
                            ? 'border-green-500 bg-green-50' 
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`
                            w-8 h-8 flex items-center justify-center rounded-md text-sm font-bold flex-shrink-0
                            ${correctAnswer === opt.key 
                              ? 'bg-green-600 text-white' 
                              : 'bg-gray-100 text-gray-700'
                            }
                          `}>
                            {opt.key}
                          </div>
                          <div className="flex-1 min-w-0">
                            {renderEditorContent(opt.value)}
                          </div>
                          {correctAnswer === opt.key && (
                            <Badge variant="default" className="bg-green-600">
                              <Check className="h-3 w-3 mr-1" />
                              Correct Answer
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Explanation Section */}
              {explanation && !isEditorEmpty(explanation) && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Explanation</h3>
                  <div className="bg-blue-50 rounded-lg p-4">
                    {renderEditorContent(explanation)}
                  </div>
                </div>
              )}

              {/* Tags Section */}
              {tags && tags.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag, idx) => (
                      <Badge key={idx} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Close Preview
              </Button>
              <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700">
                Edit Question
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ----------------------
// Main Component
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
  const [activeTab, setActiveTab] = useState('question')
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [showPreview, setShowPreview] = useState(false)

  // Fetch existing question if editing
  useEffect(() => {
    if (!activeOrg?.id || !questionId) return
    setLoading(true)
    questionsService
      .getOne(questionId, activeOrg.id)
      .then((q) => {
        setQuestion(q)
        setType((q.type as QuestionType) || 'MULTIPLE_CHOICE')
        setDifficulty((q.difficulty as Difficulty) || 'MEDIUM')
        setQuestionText(parseEditor((q as any).text))
        setExplanation(parseEditor((q as any).explanation))

        if (q.options) {
          const converted: Option[] = Object.entries(q.options).map(([key, value]) => ({
            key,
            value: parseEditor((value as any).value),
          }))
          setOptions(converted)
          setCorrectAnswer(Array.isArray(q.correctAnswer) ? (q.correctAnswer[0] ?? '') : (q.correctAnswer ?? ''))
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
        ? options.map((opt) => ({
          key: opt.key,
          text: JSON.stringify(opt.value || { blocks: [] }),
          media: null,
        }))
        : undefined

    const dto = {
      text: JSON.stringify(questionText || { blocks: [] }),
      type,
      options: sanitizedOptions,
      answer: type !== 'OPEN_ENDED' ? correctAnswer : undefined,
      explanation: explanation ? JSON.stringify(explanation) : undefined,
      difficulty,
      tags: question.tags,
    }

    setLoading(true)
    try {
      if (questionId) {
        await questionsService.update(questionId, activeOrg.id, dto)
        toast({ 
          title: '✅ Question updated', 
          description: 'Question has been successfully updated.' 
        })
      } else {
        await questionsService.create(activeOrg.id, dto)
        toast({ 
          title: '🎉 Question created', 
          description: 'Question has been successfully created.' 
        })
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
                  {questionId ? 'Edit Question' : 'Create New Question'}
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  {questionId ? 'Update question details and options' : 'Design a new question for your exams'}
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
                disabled={loading}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 min-w-[150px]"
              >
                {loading ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-pulse" />
                    Saving...
                  </>
                ) : questionId ? (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Update Question
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Question
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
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
          </Tabs>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form - Wrap the entire content in Tabs */}
          <Tabs value={activeTab} className="lg:col-span-2 space-y-6">
            {/* Question Content - Only show when tab is active */}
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
                        Write your question clearly and concisely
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

            {/* Options Content - Only show when tab is active */}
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
                            Add answer choices and mark the correct one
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
                                        <Trash className="h-4 w-4" />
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

            {/* Explanation Content - Only show when tab is active */}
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
                        Explain why the answer is correct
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

            {/* Settings Content - Only show when tab is active */}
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
                        setQuestion({ ...question, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })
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
          </Tabs>

          {/* Sidebar - Keep this outside Tabs */}
          <div className="space-y-6">
            {/* Preview Card */}
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                >
                  {loading ? (
                    <>
                      <Clock className="h-4 w-4 mr-2 animate-pulse" />
                      Saving...
                    </>
                  ) : questionId ? (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Update Question
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Question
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
                  Tips
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <p className="text-sm text-blue-700 flex items-start gap-2">
                    <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                    <span>Make questions clear and unambiguous</span>
                  </p>
                  <p className="text-sm text-blue-700 flex items-start gap-2">
                    <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                    <span>Use images and formatting to enhance clarity</span>
                  </p>
                  <p className="text-sm text-blue-700 flex items-start gap-2">
                    <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                    <span>Add explanations to help learners understand</span>
                  </p>
                  <p className="text-sm text-blue-700 flex items-start gap-2">
                    <span className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                    <span>Tag questions properly for better organization</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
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
            disabled={loading}
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700"
          >
            {loading ? 'Saving...' : questionId ? 'Update' : 'Create'}
          </Button>
        </div>
      </div>
    </div>
  )
}