/* eslint-disable react/no-unescaped-entities */
'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Clock,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flag,
  Menu,
  X,
  AlertTriangle,
  ExternalLink,
  Maximize2,
  Minimize2,
} from 'lucide-react'

import { useRequireAuth } from '@/hooks/useRequireAuth'

import Image from 'next/image'

// Mock data - replace with API call
const examData = {
  id: '2',
  title: 'Introduction to Web Development & Computer Basics',
  subject: 'Web Development',
  duration: 5, // minutes
  totalQuestions: 40,
  questions: Array(40)
    .fill(0)
    .map((_, i) => ({
      id: i + 1,
      text: `In computer architecture, what is the primary purpose of pipelining in a CPU, and how does it improve performance?`,
      options: [
        'To increase the clock speed of the CPU',
        'To allow multiple instructions to be executed simultaneously by dividing them into stages',
        'To simplify the design of the CPU by reducing the number of components',
        'To reduce the power consumption of the CPU',
      ],
      selectedAnswer: null,
      flagged: false,
    })),
}

export default function ExamPage() {
  const { user, isLoading } = useRequireAuth()
  const _params = useParams()
  const router = useRouter()

  // ----- ALL HOOKS FIRST -----
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number | null>>({})
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
  const [timeLeft, setTimeLeft] = useState(examData.duration * 60)
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isGridDrawerOpen, setIsGridDrawerOpen] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [direction, setDirection] = useState(0)
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [formHeight, setFormHeight] = useState(3402)
  const [formKey, setFormKey] = useState(0) // To force re-render

  // ----- EFFECTS -----
  useEffect(() => {
    if (timeLeft <= 0) {
      handleSubmitExam() // auto-submit
      return
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft])

  // Adjust form height on window resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setFormHeight(2400); // Shorter height for mobile
      } else {
        setFormHeight(3402); // Default height for desktop
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Call initially

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // -----------------------------
  // Show loading if user not ready
  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Icons.spinner className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-slate-600">Loading exam...</p>
        </div>
      </div>
    )
  }

  const handleAnswerSelect = (optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion]: optionIndex,
    }))
  }

  const handleFlagQuestion = () => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [currentQuestion]: !prev[currentQuestion],
    }))
  }

  const handleQuestionNavigation = (questionIndex: number) => {
    setCurrentQuestion(questionIndex)
    setIsMobileSidebarOpen(false) // Close sidebar on mobile after navigation
  }

  const _handleAutoSubmit = () => {
    // Implement auto-submit logic here
    console.log('Time is up! Auto-submitting exam...')
    // router.push('/dashboard/results')
  }

  const handleSubmitExam = () => {
    setShowSubmitConfirm(true)
  }

  const confirmSubmit = () => {
    // Implement submit logic here
    console.log('Exam submitted!', answers)
    setShowSubmitConfirm(false)
    // router.push('/dashboard/results')
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const progress = (Object.keys(answers).length / examData.totalQuestions) * 100

  const handleNext = () => {
    if (currentQuestion < examData.totalQuestions - 1) {
      setDirection(1) // moving forward
      setCurrentQuestion((prev) => prev + 1)
    }
  }

  const handlePrev = () => {
    if (currentQuestion > 0) {
      setDirection(-1) // moving backward
      setCurrentQuestion((prev) => prev - 1)
    }
  }

  const toggleFullScreen = () => {
    setIsFullScreen(!isFullScreen);
    setFormKey(prev => prev + 1); // Force re-render of iframe
  }

  const openInNewTab = () => {
    window.open('https://docs.google.com/forms/d/e/1FAIpQLScGWkwmD4OZ5KRCuWaAdynAWAWVy3iiJObP4C3Z2TV57iMgIQ/viewform', '_blank');
  }

  // ✅ Motion Variants for slide animation
  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction > 0 ? -300 : 300,
      opacity: 0,
    }),
  }

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-slate-50 relative">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="icon" onClick={() => setIsMobileSidebarOpen((v) => !v)}>
            {isMobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Icons.logo />
        </div>

        <div className="flex items-center space-x-2">
          <div
            className={`shrink-0 text-sm font-semibold px-3 py-1 rounded-md
        ${timeLeft <= 300 ? 'bg-red-100 text-red-700 animate-shake' : 'bg-slate-100 text-slate-700'}`}
          >
            <Clock /> {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {/* Sidebar - Mobile overlay + Desktop rail */}
      <div
        className={`
    fixed inset-0 z-50 bg-white shadow-sm transition-all duration-300 ease-in-out
    ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
    lg:static lg:translate-x-0 lg:flex lg:flex-col lg:border-r lg:border-slate-200 lg:h-full
    ${isDesktopSidebarOpen ? 'lg:w-72' : 'lg:w-20'}
    ${isFullScreen ? 'lg:hidden' : ''}
  `}
      >
        <div className="flex flex-col flex-1 overflow-hidden relative">
          {/* Sidebar Header (logo always; text only when expanded) */}
          <div className="p-3 border-b border-slate-200 flex items-center justify-center">
            {isDesktopSidebarOpen ? (
              <>
                {/* Full Logo when expanded */}
                <Icons.logo />
              </>
            ) : (
              /* Compact Icon when collapsed */
              <Icons.logoIcon />
            )}
          </div>

          {/* User Profile */}
          <div className="p-4 border-b border-slate-200">
            <div
              className={`flex items-center bg-slate-50 rounded-lg p-3 shadow-sm transition-all duration-300
      ${isDesktopSidebarOpen ? 'space-x-3 justify-start' : 'justify-center'}
    `}
            >
              {/* Avatar */}
              {user?.image ? (
                <Image
                  src={user.image}
                  alt={`${user.firstName} ${user.lastName}`}
                  className="h-10 w-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-medium">
                    {`${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase()}
                  </span>
                </div>
              )}

              {/* User Info (only when sidebar expanded) */}
              {isDesktopSidebarOpen && (
                <div>
                  <h3 className="font-semibold text-slate-800">
                    {user?.firstName} {user?.lastName}
                  </h3>
                  <p className="text-xs text-slate-600">Student ID: {user?.studentId ?? 'N/A'}</p>
                </div>
              )}
            </div>
          </div>

          {/* Organization (if exists) */}
          {/* Organization Info */}
          <div className="p-4 border-b border-slate-200">
            <div className="flex items-center space-x-3 p-3 bg-violet-50 border border-violet-200 rounded-lg">
              <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center shadow">
                {/* Mock org logo placeholder */}
                <span className="text-violet-600 font-bold text-sm">ORG</span>
              </div>

              {isDesktopSidebarOpen && (
                <div>
                  <h3 className="font-semibold text-slate-800">StarLight Academy</h3>
                  <p className="text-xs text-slate-600">Organization ID: ORG-1234</p>
                </div>
              )}
            </div>
          </div>

          {/* Exam Info */}
          <div className="p-4 border-b border-slate-200">
            <div className="flex items-center space-x-2 text-slate-600 mb-2">
              <BookOpen className="h-5 w-5" />
              {isDesktopSidebarOpen && <span className="font-medium">{examData.subject}</span>}
            </div>
            {isDesktopSidebarOpen && (
              <h2 className="text-base font-bold text-slate-800">{examData.title}</h2>
            )}
          </div>

          {/* Spacer */}
          <div className="flex-1 overflow-y-auto">{/* nav items */}</div>
          <Button variant="outline" size="sm" onClick={() => router.back()}>
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>

          {/* Footer pinned */}
          <div className="p-4 border-t border-slate-200 text-xs text-slate-500">
            {isDesktopSidebarOpen ? (
              <>
                <p>© 2025 KrossCheckApp</p>
                <p>Version 1.0.0</p>
                <p>Last updated: Jan 1, 2025</p>
              </>
            ) : (
              <span className="block text-center">©</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col overflow-hidden ${isFullScreen ? 'lg:ml-0' : ''}`}>
        {/* Desktop Header */}
        <div className={`hidden lg:flex bg-white border-b border-slate-200 p-4 items-center justify-between ${isFullScreen ? 'border-0' : ''}`}>
          <div className="flex items-center space-x-2">
            {/* Desktop rail toggle */}
            {!isFullScreen && (
              <Button
                variant="ghost"
                size="icon"
                className="mr-2"
                onClick={() => setIsDesktopSidebarOpen((v) => !v)}
                title={isDesktopSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {isDesktopSidebarOpen ? (
                  <ChevronLeft className="h-5 w-5 text-slate-600" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-slate-600" />
                )}
              </Button>
            )}

            <span className="ml-3 text-sm text-slate-600">
              Google Form Exam
            </span>
          </div>

          {/* Timer */}
          <div
            className={`shrink-0 text-shadow-xlg font-semibold px-3 py-1 rounded-md shadow-sm
      ${timeLeft <= 300 ? 'bg-red-100 text-red-700 animate-shake' : 'bg-slate-100 text-slate-700'}`}
          >
            <Clock /> {formatTime(timeLeft)}
          </div>

          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleFullScreen}
              className="hidden lg:flex"
            >
              {isFullScreen ? (
                <>
                  <Minimize2 className="h-4 w-4 mr-2" />
                  Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4 mr-2" />
                  Fullscreen
                </>
              )}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={openInNewTab}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Open in New Tab
            </Button>
            
            <Button
              className="bg-blue-600 hover:bg-red-700"
              onClick={handleSubmitExam}
            >
              Submit Exam
            </Button>
          </div>
        </div>

        {/* Google Form Container */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-6xl mx-auto">
            {/* Form Controls */}
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-800">{examData.title}</h2>
              
              <div className="flex space-x-2 lg:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleFullScreen}
                >
                  {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openInNewTab}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Google Form Embed */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <p className="text-sm text-slate-600">
                  This exam is powered by Google Forms. Please complete all questions before submitting.
                </p>
                
                <div className="text-sm text-slate-600 hidden lg:block">
                  Time remaining: <span className={`font-semibold ${timeLeft <= 300 ? 'text-red-600' : ''}`}>{formatTime(timeLeft)}</span>
                </div>
              </div>
              
              <div className="w-full overflow-hidden">
                <iframe 
                  key={formKey}
                  src="https://docs.google.com/forms/d/e/1FAIpQLScGWkwmD4OZ5KRCuWaAdynAWAWVy3iiJObP4C3Z2TV57iMgIQ/viewform?embedded=true" 
                  width="100%" 
                  height={formHeight}
                  frameBorder={0}
                  marginHeight={0}
                  marginWidth={0}
                  className="w-full"
                  style={{ minHeight: '500px' }}
                >
                  Loading…
                </iframe>
              </div>
              
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-between items-center">
                <p className="text-sm text-slate-600 mb-2 sm:mb-0">
                  Don't forget to click submit within the Google Form before completing the exam here.
                </p>
                
                <Button onClick={handleSubmitExam} className="bg-blue-600 hover:bg-blue-700">
                  Finalize Exam Submission
                </Button>
              </div>
            </div>
            
            {/* Mobile time display */}
            <div className="mt-4 p-3 bg-slate-100 rounded-lg text-center lg:hidden">
              <p className="text-sm text-slate-700">
                Time remaining: <span className={`font-semibold ${timeLeft <= 300 ? 'text-red-600' : ''}`}>{formatTime(timeLeft)}</span>
              </p>
            </div>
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

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex items-center space-x-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-yellow-500" />
              <h3 className="text-lg font-semibold text-slate-800">Submit Exam</h3>
            </div>
            <p className="text-slate-600 mb-6">
              Are you sure you want to submit your exam? This action cannot be undone.
            </p>
            <div className="flex space-x-3 justify-end">
              <Button variant="outline" onClick={() => setShowSubmitConfirm(false)}>
                Cancel
              </Button>
              <Button onClick={confirmSubmit} className="bg-blue-600 hover:bg-blue-700">
                Submit Exam
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile sidebar backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}
    </div>
  )
}