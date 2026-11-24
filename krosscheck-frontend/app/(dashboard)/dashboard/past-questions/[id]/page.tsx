// app/past-questions/[id]/page.tsx
'use client'

import React, { useState, useEffect } from 'react'
import { useParams, usePathname, useRouter } from 'next/navigation'
import { PastQuestion, Answer } from '@/types/past-question'
import { pastQuestionsService } from '@/lib/services/past-questions.service'
import { useToast } from '@/components/ui/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  Calendar,
  Building,
  BookOpen,
  CheckCircle2,
  Plus,
  FileQuestion,
  GraduationCap,
  Link,
  FileImage,
  FileType,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Share2,
} from 'lucide-react'

export default function PastQuestionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const pathname = usePathname()
  const { toast } = useToast()
  const libraryPath = pathname.startsWith('/dashboard')
    ? '/dashboard/past-questions'
    : '/past-questions'
  const pastQuestionId = params.id as string

  const [pastQuestion, setPastQuestion] = useState<PastQuestion | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [zoom, setZoom] = useState(100)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(true)
  const [previewError, setPreviewError] = useState('')

  useEffect(() => {
    if (pastQuestionId) {
      loadPastQuestion()
    }
  }, [pastQuestionId])
  useEffect(() => {
    if (!pastQuestion?.id) {
      setPreviewUrl(null)
      setPreviewLoading(false)
      return
    }

    let cancelled = false
    let objectUrl: string | null = null

    setPreviewLoading(true)
    setPreviewError('')
    setPreviewUrl(null)

    pastQuestionsService.getPreviewUrl(pastQuestion.id)
      .then(url => {
        objectUrl = url
        if (!cancelled) setPreviewUrl(url)
        else URL.revokeObjectURL(url)
      })
      .catch(error => {
        if (!cancelled) {
          setPreviewError(
            error instanceof Error
              ? error.message
              : 'The PDF preview could not be loaded.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false)
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [pastQuestion?.id])

  const loadPastQuestion = async () => {
    try {
      setLoading(true)
      const data = await pastQuestionsService.getPastQuestion(pastQuestionId)
      setPastQuestion(data)
    } catch (error) {
      console.error('Failed to load past question:', error)
    } finally {
      setLoading(false)
    }
  }

  const downloadPaper = async () => {
    if (!pastQuestion) return
    await pastQuestionsService.download(
      pastQuestion.id,
      pastQuestion.filename || `${pastQuestion.courseCode}.pdf`
    )
  }

  const previewPaper = async () => {
    if (!pastQuestion) return
    await pastQuestionsService.preview(pastQuestion.id)
  }

  const sharePastQuestion = async () => {
    if (!pastQuestion) return

    const shareUrl = window.location.href
    const shareTitle = pastQuestion.title || 'KrossCheck Past Question'
    const shareText = `Check out this past question on KrossCheck: ${shareTitle}`

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        })
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        toast({
          title: 'Link copied',
          description: 'The Past Question link has been copied.',
        })
      } else {
        const textArea = document.createElement('textarea')
        textArea.value = shareUrl
        textArea.style.position = 'fixed'
        textArea.style.opacity = '0'
        document.body.appendChild(textArea)
        textArea.select()
        const copied = document.execCommand('copy')
        textArea.remove()

        if (!copied) throw new Error('Could not copy the link.')

        toast({
          title: 'Link copied',
          description: 'The Past Question link has been copied.',
        })
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return

      toast({
        title: 'Unable to share',
        description: 'Please copy the page URL and share it manually.',
        variant: 'destructive',
      })
    }
  }

  const createPracticeTest = () => {
    if (!pastQuestion) return

    const title = `${pastQuestion.courseCode || pastQuestion.courseTitle || 'Past Question'} Practice Test`
    const description = `Practice test based on ${pastQuestion.title}. Add the questions manually after creating the exam.`

    const query = new URLSearchParams({
      title,
      description,
      sourcePastQuestion: pastQuestion.id,
    })

    router.push(`/dashboard/exams/create?${query.toString()}`)
  }

  const showExamLinkingNotice = () => {
    toast({
      title: 'Exam linking is not available yet',
      description: 'You can create a practice test from this Past Question. Persistent linking to an existing exam will be added in a future update.',
    })
  }
  const requestSolution = async () => {
    if (!pastQuestion) return
    const result = await pastQuestionsService.requestSolution(pastQuestion.id)
    setPastQuestion({ ...pastQuestion, solutionRequestCount: result.solutionRequestCount })
    toast({
      title: 'Solution requested',
      description: 'Contributors can now see the demand for this paper.',
    })
  }

  const getAnswerTypeIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return <FileText className="h-4 w-4" />
      case 'doc':
        return <FileType className="h-4 w-4" />
      case 'image':
        return <FileImage className="h-4 w-4" />
      case 'text':
        return <FileText className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getAnswerTypeColor = (type: string) => {
    switch (type) {
      case 'pdf':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'doc':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'image':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'text':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto p-6">
          <Skeleton className="h-6 w-32 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <Skeleton className="h-[800px] rounded-xl" />
            </div>
            <div className="lg:col-span-4 space-y-4">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!pastQuestion) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md border-0 shadow-lg">
          <CardContent className="p-8 text-center">
            <FileQuestion className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Past Question Not Found</h2>
            <p className="text-gray-600 mb-6">
              The past question you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => router.push(libraryPath)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Past Questions
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => router.push(libraryPath)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="h-6 w-px bg-gray-300" />
              <h1 className="text-lg font-semibold text-gray-900 truncate max-w-md">
                {pastQuestion.title}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={sharePastQuestion}>
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={downloadPaper}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main PDF Viewer - Center */}
          <div className="lg:col-span-8 order-2 lg:order-1">
            <Card className="border-0 shadow-lg overflow-hidden">
              {/* PDF Controls */}
              <div className="bg-gray-100 border-b px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setZoom(Math.max(50, zoom - 10))}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium text-gray-700 min-w-[60px] text-center">
                    {zoom}%
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setZoom(Math.min(200, zoom + 10))}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <div className="h-5 w-px bg-gray-300 mx-2" />
                  <Button variant="ghost" size="sm">
                    <Maximize2 className="h-4 w-4" />
                  </Button>
                </div>
                <Badge className="bg-gray-200 text-gray-700">
                  {pastQuestion.questionPages} pages
                </Badge>
              </div>

              {/* PDF Viewer Container */}
              <div className="bg-gray-200 overflow-y-auto" style={{ height: '800px' }}>
                <div className="py-6 px-4">
                  {/* Embedded PDF - Replace with actual PDF URL */}
                  {previewUrl ? (
                    <iframe
                      src={`${previewUrl}#view=FitH`}
                      className="w-full bg-white shadow-lg mx-auto"
                      style={{
                        height: '1100px',
                        maxWidth: `${zoom}%`,
                        transition: 'max-width 0.2s ease',
                      }}
                      title="Past Question PDF"
                    />
                  ) : (
                    <div
                      className="bg-white shadow-lg mx-auto p-12 text-center"
                      style={{ maxWidth: '800px' }}
                    >
                      <FileText className="h-24 w-24 text-gray-300 mx-auto mb-6" />
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {previewLoading ? "Loading PDF preview..." : "PDF Preview Not Available"}
                      </h3>
                      <p className="text-gray-600 mb-6">
                        {previewError || "The document preview is not available. Please download the file to view it."}
                      </p>
                      <Button onClick={previewPaper}>
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Right Sidebar - Information */}
          <div className="lg:col-span-4 order-1 lg:order-2 space-y-6">
            {/* Quick Info Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-0">
                {/* Engagement Stats */}
                <div className="px-6 pt-6 pb-4 border-b">
                  <div className="flex items-center gap-4 text-sm text-gray-700 mb-4">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold">86%</span>
                      <span className="text-gray-500">(7)</span>
                    </div>
                    <span className="text-gray-300">•</span>
                    <span>24K views</span>
                    <span className="text-gray-300">•</span>
                    <span>{pastQuestion.questionPages} pages</span>
                  </div>

                  <h2 className="text-2xl font-bold text-gray-900 mb-3">{pastQuestion.title}</h2>

                  <p className="text-gray-700 text-sm leading-relaxed mb-4">
                    {pastQuestion.description.length > 150
                      ? `${pastQuestion.description.substring(0, 150)}...`
                      : pastQuestion.description}
                  </p>

                  {pastQuestion.description.length > 150 && (
                    <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                      Full description
                    </button>
                  )}
                </div>

                {/* Upload Info */}
                <div className="px-6 py-4 border-b">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <span>Uploaded by</span>
                    <button className="font-medium text-blue-600 hover:text-blue-700">
                      {pastQuestion.uploadedBy || 'Anonymous'}
                    </button>
                    <span className="text-gray-500">
                      on{' '}
                      {new Date(pastQuestion.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    <span className="text-xs text-gray-500">
                      ✨ AI-enhanced title and description
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="px-6 py-4 border-b">
                  <div className="grid grid-cols-4 gap-3">
                    <button
                      onClick={downloadPaper}
                      className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <Download className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Download</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <BookOpen className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Save</span>
                    </button>
                    <button type="button" onClick={sharePastQuestion} className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <Share2 className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Share</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <span className="text-sm font-bold text-gray-700">86%</span>
                      <span className="text-xs font-medium text-gray-700">Rating</span>
                    </button>
                  </div>
                </div>

                {/* Secondary Actions */}
                <div className="px-6 py-4 border-b">
                  <div className="grid grid-cols-4 gap-3">
                    <button className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <Eye className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Read</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <FileText className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Print</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <Link className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Embed</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <FileType className="h-5 w-5 text-gray-700" />
                      <span className="text-xs font-medium text-gray-700">Translate</span>
                    </button>
                  </div>
                </div>

                {/* Document Details */}
                <div className="px-6 py-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Institution</span>
                      <span className="font-medium text-gray-900">{pastQuestion.institution}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Course Code</span>
                      <span className="font-medium text-gray-900">{pastQuestion.courseCode}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Subject</span>
                      <span className="font-medium text-gray-900">{pastQuestion.subject}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Year</span>
                      <span className="font-medium text-gray-900">{pastQuestion.year}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">File Size</span>
                      <span className="font-medium text-gray-900">
                        {pastQuestion.questionFileSize}
                      </span>
                    </div>
                    {pastQuestion.answers.length > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Answers</span>
                        <Badge className="bg-green-100 text-green-800 border-green-200">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          {pastQuestion.answers.length} Available
                        </Badge>
                      </div>
                    )}
                  </div>

                  {pastQuestion.tags.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex flex-wrap gap-2">
                        {pastQuestion.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="text-xs hover:bg-gray-50 cursor-pointer"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Document Stats</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Questions</span>
                    <span className="font-semibold text-gray-900">
                      {pastQuestion.questionPages} pages
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Answers</span>
                    <span className="font-semibold text-gray-900">
                      {pastQuestion.answers.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Linked Exams</span>
                    <span className="font-semibold text-gray-900">
                      {pastQuestion.linkedExams.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Study Materials</span>
                    <span className="font-semibold text-gray-900">
                      {pastQuestion.linkedContents.length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6 space-y-3">
                <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <Button className="w-full bg-blue-600 hover:bg-blue-700" onClick={createPracticeTest}>
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Create Practice Test
                </Button>
                <Button variant="outline" className="w-full" onClick={requestSolution}>
                  <Plus className="h-4 w-4 mr-2" />
                  Request Solution ({pastQuestion.solutionRequestCount})
                </Button>
                <Button variant="outline" className="w-full" onClick={showExamLinkingNotice}>
                  <Link className="h-4 w-4 mr-2" />
                  Link to Exam
                </Button>
              </CardContent>
            </Card>

            {/* Answers Preview */}
            {pastQuestion.answers.length > 0 && (
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-base">Available Answers</CardTitle>
                  <CardDescription className="text-xs">
                    {pastQuestion.answers.length} solution
                    {pastQuestion.answers.length !== 1 ? 's' : ''} available
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {pastQuestion.answers.slice(0, 3).map((answer) => (
                    <div
                      key={answer.id}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getAnswerTypeIcon(answer.type)}
                          <span className="text-sm font-medium">{answer.type.toUpperCase()}</span>
                          {answer.isVerified && <CheckCircle2 className="h-3 w-3 text-green-600" />}
                        </div>
                        <Button size="sm" variant="ghost">
                          <Eye className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {pastQuestion.answers.length > 3 && (
                    <Button variant="link" className="w-full text-sm" size="sm">
                      View all {pastQuestion.answers.length} answers
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Bottom Tabs Section */}
        <div className="mt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
              <TabsTrigger
                value="overview"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="answers"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent"
              >
                Answers ({pastQuestion.answers.length})
              </TabsTrigger>
              <TabsTrigger
                value="linked"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent"
              >
                Linked Content
              </TabsTrigger>
              <TabsTrigger
                value="practice"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent"
              >
                Practice
              </TabsTrigger>
            </TabsList>

            <div className="mt-6">
              <TabsContent value="overview" className="mt-0">
                <Card className="border-0 shadow-lg">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-4">About this Past Question</h3>
                    <p className="text-gray-700 leading-relaxed mb-6">{pastQuestion.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600 mb-1">
                          {pastQuestion.questionPages}
                        </div>
                        <div className="text-sm text-gray-600">Question Pages</div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600 mb-1">
                          {pastQuestion.answers.length}
                        </div>
                        <div className="text-sm text-gray-600">Available Answers</div>
                      </div>
                      <div className="p-4 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600 mb-1">
                          {pastQuestion.year}
                        </div>
                        <div className="text-sm text-gray-600">Exam Year</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="answers" className="mt-0">
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Answers & Solutions</CardTitle>
                        <CardDescription>Available answers for this past question</CardDescription>
                      </div>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Answer
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {pastQuestion.answers.length === 0 ? (
                      <div className="text-center py-12">
                        <FileQuestion className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          No Answers Available
                        </h3>
                        <p className="text-gray-600 mb-6">
                          Be the first to upload answers for this past question.
                        </p>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Upload Answers
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {pastQuestion.answers.map((answer) => (
                          <Card key={answer.id} className="border-l-4 border-l-green-500">
                            <CardContent className="p-6">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <div className="flex items-center gap-2">
                                      {getAnswerTypeIcon(answer.type)}
                                      <Badge className={getAnswerTypeColor(answer.type)}>
                                        {answer.type.toUpperCase()}
                                      </Badge>
                                    </div>
                                    {answer.isVerified && (
                                      <Badge className="bg-green-100 text-green-800 border-green-200 flex items-center gap-1">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Verified
                                      </Badge>
                                    )}
                                  </div>

                                  {answer.type === 'text' ? (
                                    <div className="prose max-w-none">
                                      <p className="text-gray-700 whitespace-pre-wrap">
                                        {answer.content}
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-4 text-sm text-gray-600">
                                      <span>File: {answer.content.split('/').pop()}</span>
                                      {answer.fileSize && <span>Size: {answer.fileSize}</span>}
                                      {answer.pages && <span>Pages: {answer.pages}</span>}
                                    </div>
                                  )}

                                  <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                                    <span>Uploaded by: {answer.uploadedBy}</span>
                                    <span>•</span>
                                    <span>{new Date(answer.createdAt).toLocaleDateString()}</span>
                                  </div>
                                </div>

                                <div className="flex gap-2 ml-4">
                                  {answer.type !== 'text' && (
                                    <Button size="sm" variant="outline">
                                      <Download className="h-4 w-4 mr-1" />
                                      Download
                                    </Button>
                                  )}
                                  <Button size="sm">
                                    <Eye className="h-4 w-4 mr-1" />
                                    View
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="linked" className="mt-0">
                <div className="grid gap-6 md:grid-cols-2">
                  <Card className="border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <GraduationCap className="h-5 w-5 text-blue-500" />
                        Linked Practice Exams
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Exams including these questions
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {pastQuestion.linkedExams.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <GraduationCap className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-sm">No exams linked yet</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <h4 className="font-medium text-sm">Mathematics Practice Test</h4>
                              <p className="text-xs text-gray-600">25 questions • 45 minutes</p>
                            </div>
                            <Button size="sm" variant="outline">
                              <Eye className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="h-5 w-5 text-green-500" />
                        Linked Study Materials
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Additional related content
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {pastQuestion.linkedContents.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-sm">No content linked yet</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <h4 className="font-medium text-sm">Solution Explanations</h4>
                              <p className="text-xs text-gray-600">Step-by-step solutions</p>
                            </div>
                            <Button size="sm" variant="outline">
                              <Eye className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="practice" className="mt-0">
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle>Practice with this Past Question</CardTitle>
                    <CardDescription>Test your knowledge with interactive practice</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-12">
                      <GraduationCap className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        Create a Practice Test
                      </h3>
                      <p className="text-gray-600 mb-6 max-w-md mx-auto">
                        Transform this past question into an interactive practice test to improve
                        your preparation.
                      </p>
                      <Button size="lg" className="bg-blue-600 hover:bg-blue-700" onClick={createPracticeTest}>
                        <Plus className="h-5 w-5 mr-2" />
                        Create Practice Test
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
