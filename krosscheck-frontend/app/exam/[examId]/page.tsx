/* eslint-disable react/no-unescaped-entities */
'use client'

import React, { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { ChevronLeft, ChevronRight, BookOpen, AlertTriangle } from 'lucide-react'

import { useRequireAuth } from '@/hooks/useRequireAuth'
import { useExamAttempt } from '@/hooks/useExamAttempt'

import { ExamHeader } from './components/ExamHeader'
import { ExamSidebar } from './components/ExamSidebar'
import { QuestionCard } from './components/QuestionCard'
import { QuestionGrid } from './components/QuestionGrid'
import type { Question } from '@/hooks/useExamAttempt'
import { SubmitConfirmation } from './components/SubmitConfirmation'

export default function ExamPage() {
  const { user, isLoading: authLoading } = useRequireAuth()
  const params = useParams()
  const router = useRouter()

  const orgId = params.orgId as string
  const examId = params.examId as string

  const {
    examData,
    attempt,
    currentQuestion,
    answers,
    flaggedQuestions,
    timeLeft,
    isLoading: examLoading,
    error,
    handleAnswerSelect,
    handleFlagQuestion,
    handleSubmitExam,
    setCurrentQuestion,
  } = useExamAttempt()

  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isGridDrawerOpen, setIsGridDrawerOpen] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [direction, setDirection] = useState(0)

  const handleNext = () => {
    if (currentQuestion < (examData?.totalQuestions || 0) - 1) {
      setDirection(1)
      setCurrentQuestion(currentQuestion + 1)
    }
  }

  const handlePrev = () => {
    if (currentQuestion > 0) {
      setDirection(-1)
      setCurrentQuestion(currentQuestion - 1)
    }
  }

  const handleQuestionNavigation = (questionIndex: number) => {
    setCurrentQuestion(questionIndex)
    setIsMobileSidebarOpen(false)
    setIsGridDrawerOpen(false)
  }

  const confirmSubmit = () => {
    handleSubmitExam()
    setShowSubmitConfirm(false)
  }

  // Show loading states
  if (authLoading || examLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Icons.spinner className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-slate-600">Loading exam...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error || !examData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Error Loading Exam</h2>
          <p className="text-slate-600 mb-4">{error || 'Exam not found'}</p>
          <Button onClick={() => router.back()}>Go Back</Button>
        </div>
      </div>
    )
  }

  const currentQuestionData = examData.questions?.[currentQuestion]
  if (!currentQuestionData?.question) {
    return null
  }

  const questionForCard: Question = {
    id: currentQuestionData.questionId,
    text: currentQuestionData.question.text,
    options: Object.values(currentQuestionData.question.options ?? {}),
    selectedAnswer: answers[currentQuestionData.questionId] ?? null,
    flagged: Boolean(flaggedQuestions[currentQuestionData.questionId]),
  }

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-slate-50 relative">
      {/* Mobile Header */}
      <ExamHeader
        timeLeft={timeLeft}
        currentQuestion={currentQuestion}
        totalQuestions={examData.totalQuestions}
        isFlagged={flaggedQuestions[currentQuestionData.questionId]}
        onToggleSidebar={() => setIsMobileSidebarOpen(v => !v)}
        onFlagQuestion={() => handleFlagQuestion(currentQuestionData.questionId)}
        isMobile
        isSidebarOpen={isMobileSidebarOpen}
      />

      {/* Sidebar */}
      <ExamSidebar
        user={user}
        examTitle={examData.title}
        subject={examData.subject}
        isOpen={isDesktopSidebarOpen}
        onToggle={() => setIsDesktopSidebarOpen(v => !v)}
        onBack={() => router.back()}
      />

      {/* Mobile sidebar backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Desktop Header */}
        <ExamHeader
          timeLeft={timeLeft}
          currentQuestion={currentQuestion}
          totalQuestions={examData.totalQuestions}
          isFlagged={flaggedQuestions[currentQuestionData.questionId]}
          onToggleSidebar={() => setIsDesktopSidebarOpen(v => !v)}
          onFlagQuestion={() => handleFlagQuestion(currentQuestionData.questionId)}
        />

        {/* Question & Grid side by side */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left - Question Card */}
            <div className="lg:col-span-2 flex flex-col space-y-6">
              <div className="relative w-full flex-1 group overflow-hidden">
                <QuestionCard
                  question={questionForCard}
                  questionIndex={currentQuestion}
                  totalQuestions={examData.totalQuestions}
                  selectedAnswer={answers[currentQuestionData.questionId] ?? null}
                  onAnswerSelect={(optionIndex) =>
                    handleAnswerSelect(currentQuestionData.questionId, optionIndex)
                  }
                  direction={direction}
                />

                {/* Floating Navigation Buttons */}
                {currentQuestion > 0 && (
                  <button
                    onClick={handlePrev}
                    className="absolute left-2 top-1/2 -translate-y-1/2
                      h-12 w-12 flex items-center justify-center rounded-full
                      bg-slate-800/70 text-white shadow-lg
                      hover:bg-slate-800/90 transition
                      md:opacity-0 md:group-hover:opacity-100"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                )}

                {currentQuestion < examData.totalQuestions - 1 && (
                  <button
                    onClick={handleNext}
                    className="absolute right-2 top-1/2 -translate-y-1/2
                      h-12 w-12 flex items-center justify-center rounded-full
                      bg-blue-600/70 text-white shadow-lg
                      hover:bg-blue-600/90 transition
                      md:opacity-0 md:group-hover:opacity-100
                      animate-pulse md:animate-none"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                )}
              </div>

              {/* Desktop Navigation */}
              <div className="hidden lg:flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={handlePrev}
                  disabled={currentQuestion === 0}
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Previous
                </Button>

                <span className="text-sm text-slate-600">
                  {currentQuestion + 1} / {examData.totalQuestions}
                </span>

                <Button
                  onClick={handleNext}
                  disabled={currentQuestion === examData.totalQuestions - 1}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>

            {/* Right - Progress + Grid (Desktop) */}
            <QuestionGrid
              questions={examData.questions}
              currentQuestion={currentQuestion}
              answers={answers}
              flaggedQuestions={flaggedQuestions}
              onQuestionSelect={handleQuestionNavigation}
              onSubmitExam={() => setShowSubmitConfirm(true)}
            />
          </div>
        </div>
      </div>

      {/* Floating Button - Mobile */}
      <div className="lg:hidden fixed bottom-6 right-6 z-50">
        <Button
          className="rounded-full h-14 w-14 shadow-lg bg-blue-600 hover:bg-blue-700"
          onClick={() => setIsGridDrawerOpen(true)}
        >
          <BookOpen className="h-6 w-6 text-white" />
        </Button>
      </div>

      {/* Slide-over Drawer - Mobile Question Grid */}
      <QuestionGrid
        questions={examData.questions}
        currentQuestion={currentQuestion}
        answers={answers}
        flaggedQuestions={flaggedQuestions}
        onQuestionSelect={handleQuestionNavigation}
        onSubmitExam={() => setShowSubmitConfirm(true)}
        isOpen={isGridDrawerOpen}
        onClose={() => setIsGridDrawerOpen(false)}
        isMobile
      />

      {/* Submit Confirmation Modal */}
      <SubmitConfirmation
        isOpen={showSubmitConfirm}
        answeredCount={Object.keys(answers).length}
        totalQuestions={examData.totalQuestions}
        onCancel={() => setShowSubmitConfirm(false)}
        onConfirm={confirmSubmit}
      />
    </div>
  )
}