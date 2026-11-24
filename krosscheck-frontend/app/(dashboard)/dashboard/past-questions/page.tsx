// app/past-questions/page.tsx
'use client'

import React, { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { PastQuestion } from '@/types/past-question'
import { pastQuestionsService } from '@/lib/services/past-questions.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { UploadPastQuestionModal } from './components/upload-past-question-modal'
import { DocumentThumbnail } from './components/document-thumbnail'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Search,
  Filter,
  FileText,
  Download,
  Eye,
  Calendar,
  Building,
  BookOpen,
  Plus,
  FileQuestion,
  GraduationCap,
  Users,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

export default function PastQuestionsListPage() {
  const router = useRouter()
  const pathname = usePathname()
  const detailBasePath = pathname.startsWith('/dashboard')
    ? '/dashboard/past-questions'
    : '/past-questions'
  const [pastQuestions, setPastQuestions] = useState<PastQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSubject, setSelectedSubject] = useState<string>('all')
  const [selectedYear, setSelectedYear] = useState<string>('all')
  const [selectedInstitution, setSelectedInstitution] = useState<string>('all')
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)

  const [subjects, setSubjects] = useState<string[]>(['all'])
  const [years, setYears] = useState<string[]>(['all'])
  const [institutions, setInstitutions] = useState<string[]>(['all'])

  useEffect(() => {
    pastQuestionsService
      .getFilters()
      .then((filters) => {
        setSubjects(['all', ...filters.courseCodes])
        setYears(['all', ...filters.years.map(String)])
        setInstitutions(['all', ...filters.institutions])
      })
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    loadPastQuestions()
  }, [searchTerm, selectedSubject, selectedYear, selectedInstitution])

  const loadPastQuestions = async () => {
    try {
      setLoading(true)
      const params: any = {}
      if (searchTerm) params.search = searchTerm
      if (selectedSubject !== 'all') params.courseCode = selectedSubject
      if (selectedYear !== 'all') params.examinationYear = parseInt(selectedYear)
      if (selectedInstitution !== 'all') params.institution = selectedInstitution

      const data = await pastQuestionsService.listPastQuestions(params)
      setPastQuestions(data.pastQuestions)
    } catch (error) {
      console.error('Failed to load past questions:', error)
    } finally {
      setLoading(false)
    }
  }

  const getAnswerStatus = (pastQuestion: PastQuestion) => {
    if (pastQuestion.answers.length === 0) {
      return {
        badge: (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            No Answers
          </Badge>
        ),
        icon: <XCircle className="h-3 w-3 text-amber-600" />,
      }
    }

    const hasVerified = pastQuestion.answers.some((ans) => ans.isVerified)
    const answerTypes = [...new Set(pastQuestion.answers.map((ans) => ans.type))]

    return {
      badge: (
        <div className="flex gap-1">
          {hasVerified && (
            <Badge className="bg-green-100 text-green-700 border-green-200 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </Badge>
          )}
          {answerTypes.map((type) => (
            <Badge key={type} variant="outline" className="text-xs capitalize bg-blue-50">
              {type}
            </Badge>
          ))}
        </div>
      ),
      icon: <CheckCircle2 className="h-3 w-3 text-green-600" />,
    }
  }

  const handleDownload = async (pastQuestion: PastQuestion, e: React.MouseEvent) => {
    e.stopPropagation()
    await pastQuestionsService.download(
      pastQuestion.id,
      pastQuestion.filename || `${pastQuestion.courseCode}.pdf`
    )
  }

  const handleView = async (pastQuestion: PastQuestion, e: React.MouseEvent) => {
    e.stopPropagation()
    await pastQuestionsService.preview(pastQuestion.id)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30">
        <div className="container mx-auto p-6 space-y-8">
          {/* Header Skeleton */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-3">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-5 w-48" />
            </div>
            <Skeleton className="h-12 w-40 rounded-2xl" />
          </div>

          {/* Stats Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>

          {/* Filters Skeleton */}
          <div className="flex flex-col md:flex-row gap-4">
            <Skeleton className="h-12 flex-1 rounded-2xl" />
            <Skeleton className="h-12 w-32 rounded-2xl" />
            <Skeleton className="h-12 w-32 rounded-2xl" />
            <Skeleton className="h-12 w-40 rounded-2xl" />
          </div>

          {/* Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="border-0 shadow-lg rounded-2xl overflow-hidden">
                <CardHeader className="pb-3">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-48 w-full rounded-lg" />
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-10 w-full rounded-lg" />
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const totalQuestions = pastQuestions.length
  const questionsWithAnswers = pastQuestions.filter((pq) => pq.answers.length > 0).length
  const uniqueInstitutions = [...new Set(pastQuestions.map((pq) => pq.institution))].length
  const uniqueSubjects = [...new Set(pastQuestions.map((pq) => pq.subject))].length

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-3">
            <h1 className="text-4xl font-bold bg-gradient-to-br from-gray-900 to-blue-600 bg-clip-text text-transparent">
              Past Questions Library
            </h1>
            <p className="text-lg text-gray-600 font-medium">
              Access {totalQuestions} examination papers with verified solutions
            </p>
          </div>

          <Button
            onClick={() => setIsUploadModalOpen(true)}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 font-semibold group"
            size="lg"
          >
            <Plus className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
            Upload New
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{totalQuestions}</div>
                <div className="text-sm text-gray-600">Total Papers</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{questionsWithAnswers}</div>
                <div className="text-sm text-gray-600">With Solutions</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Building className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{uniqueInstitutions}</div>
                <div className="text-sm text-gray-600">Institutions</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                <GraduationCap className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{uniqueSubjects}</div>
                <div className="text-sm text-gray-600">Subjects</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Search by course code, subject, institution, or tags..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 rounded-2xl border-2 border-gray-200/50 bg-white focus:border-blue-500/50 transition-all duration-300 text-base"
                />
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-12 rounded-2xl border-2 border-gray-200/50 bg-white hover:bg-white transition-all duration-300"
                  >
                    <Filter className="h-5 w-5 mr-2" />
                    <span className="font-medium">
                      {selectedSubject === 'all' ? 'All Subjects' : selectedSubject}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="rounded-2xl border-2 border-gray-200/50 bg-white/95 backdrop-blur-sm max-h-64 overflow-y-auto">
                  {subjects.map((subject) => (
                    <DropdownMenuItem
                      key={subject}
                      onClick={() => setSelectedSubject(subject)}
                      className="capitalize rounded-lg font-medium hover:bg-gray-50/80 transition-colors"
                    >
                      {subject}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-12 rounded-2xl border-2 border-gray-200/50 bg-white hover:bg-white transition-all duration-300"
                  >
                    <Calendar className="h-5 w-5 mr-2" />
                    <span className="font-medium">
                      {selectedYear === 'all' ? 'All Years' : selectedYear}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="rounded-2xl border-2 border-gray-200/50 bg-white/95 backdrop-blur-sm">
                  {years.map((year) => (
                    <DropdownMenuItem
                      key={year}
                      onClick={() => setSelectedYear(year)}
                      className="rounded-lg font-medium hover:bg-gray-50/80 transition-colors"
                    >
                      {year}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-12 rounded-2xl border-2 border-gray-200/50 bg-white hover:bg-white transition-all duration-300"
                  >
                    <Building className="h-5 w-5 mr-2" />
                    <span className="font-medium">
                      {selectedInstitution === 'all' ? 'All Institutions' : selectedInstitution}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="rounded-2xl border-2 border-gray-200/50 bg-white/95 backdrop-blur-sm">
                  {institutions.map((institution) => (
                    <DropdownMenuItem
                      key={institution}
                      onClick={() => setSelectedInstitution(institution)}
                      className="rounded-lg font-medium hover:bg-gray-50/80 transition-colors"
                    >
                      {institution}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardContent>
        </Card>

        {/* Past Questions Grid */}
        {pastQuestions.length === 0 ? (
          <Card className="border-0 shadow-xl rounded-3xl bg-white/80 backdrop-blur-sm text-center py-16">
            <CardContent className="space-y-6">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-3xl flex items-center justify-center mx-auto">
                <FileQuestion className="h-12 w-12 text-blue-500" />
              </div>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold text-gray-900">No past questions found</h3>
                <p className="text-gray-600 text-lg max-w-md mx-auto">
                  {searchTerm ||
                  selectedSubject !== 'all' ||
                  selectedYear !== 'all' ||
                  selectedInstitution !== 'all'
                    ? 'Try adjusting your search criteria to find more past questions.'
                    : 'Be the first to upload past questions and help students succeed.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => setIsUploadModalOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-2xl shadow-lg"
                  size="lg"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Upload First Paper
                </Button>
                {(searchTerm ||
                  selectedSubject !== 'all' ||
                  selectedYear !== 'all' ||
                  selectedInstitution !== 'all') && (
                  <Button
                    onClick={() => {
                      setSearchTerm('')
                      setSelectedSubject('all')
                      setSelectedYear('all')
                      setSelectedInstitution('all')
                    }}
                    variant="outline"
                    className="border-2 border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-6 py-3 rounded-2xl shadow-lg"
                    size="lg"
                  >
                    Clear All Filters
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {pastQuestions.map((pastQuestion) => {
              const answerStatus = getAnswerStatus(pastQuestion)

              return (
                <Card
                  key={pastQuestion.id}
                  className="border-0 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer group hover:scale-105"
                  onClick={() => router.push(`${detailBasePath}/${pastQuestion.slug}`)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base font-semibold group-hover:text-blue-600 transition-colors line-clamp-2 leading-tight">
                          {pastQuestion.courseCode}
                        </CardTitle>
                        <CardDescription className="text-sm text-gray-600 mt-1 line-clamp-1">
                          {pastQuestion.subject} • {pastQuestion.year}
                        </CardDescription>
                      </div>
                      <div className="flex flex-col items-end gap-1 ml-2">
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs">
                          {pastQuestion.year}
                        </Badge>
                        {answerStatus.badge}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pb-3">
                    {/* Enhanced Document Thumbnail */}
                    <div className="mb-3">
                      <DocumentThumbnail
                        title={pastQuestion.title}
                        year={pastQuestion.year}
                        subject={pastQuestion.subject}
                        fileSize={pastQuestion.questionFileSize}
                        pages={pastQuestion.questionPages}
                        width={240}
                        height={160}
                        className="w-full"
                        onClick={() => router.push(`${detailBasePath}/${pastQuestion.slug}`)}
                        showInfo={false}
                      />
                    </div>

                    <p className="text-sm text-gray-600 line-clamp-2 mb-3 leading-relaxed">
                      {pastQuestion.description}
                    </p>

                    <div className="flex flex-wrap gap-1 mb-3">
                      <Badge variant="secondary" className="bg-gray-100 text-gray-800 text-xs">
                        {pastQuestion.subject}
                      </Badge>
                      {pastQuestion.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {pastQuestion.tags.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{pastQuestion.tags.length - 2}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Building className="h-3 w-3" />
                        <span className="truncate max-w-[100px]">{pastQuestion.institution}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          <span>{pastQuestion.questionFileSize}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>{pastQuestion.questionPages}p</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="pt-0">
                    <div className="flex gap-2 w-full">
                      <Button
                        variant="outline"
                        className="flex-1 text-xs h-9"
                        size="sm"
                        onClick={(e) => handleDownload(pastQuestion, e)}
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Download
                      </Button>
                      <Button
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-xs h-9"
                        size="sm"
                        onClick={(e) => handleView(pastQuestion, e)}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Preview
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        )}

        {/* Upload Modal */}
        <UploadPastQuestionModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={() => {
            loadPastQuestions()
            setIsUploadModalOpen(false)
          }}
        />
      </div>
    </div>
  )
}
