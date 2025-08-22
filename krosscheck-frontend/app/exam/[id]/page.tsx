'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from "framer-motion";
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
    AlertTriangle
} from 'lucide-react'

import { useRequireAuth } from '@/hooks/useRequireAuth'

// Mock data - replace with API call
const examData = {
    id: '1',
    title: 'Introduction to Web Development & Computer Basics',
    subject: 'Web Development',
    duration: 5, // minutes
    totalQuestions: 40,
    questions: Array(40).fill(0).map((_, i) => ({
        id: i + 1,
        text: `In computer architecture, what is the primary purpose of pipelining in a CPU, and how does it improve performance?`,
        options: [
            'To increase the clock speed of the CPU',
            'To allow multiple instructions to be executed simultaneously by dividing them into stages',
            'To simplify the design of the CPU by reducing the number of components',
            'To reduce the power consumption of the CPU'
        ],
        selectedAnswer: null,
        flagged: false
    }))
}

export default function ExamPage() {
    const { user, isLoading } = useRequireAuth()
    const params = useParams()
    const router = useRouter()
    const [currentQuestion, setCurrentQuestion] = useState(0)
    const [answers, setAnswers] = useState<Record<number, number | null>>({})
    const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
    const [timeRemaining, setTimeRemaining] = useState(examData.duration * 60)
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true)   // desktop rail (open by default)
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)   // mobile left sidebar
    const [isGridDrawerOpen, setIsGridDrawerOpen] = useState(false)          // mobile question grid slide-over

    const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)


    // Show loading state while checking authentication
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

    // Timer implementation
    const [timeLeft, setTimeLeft] = useState(examData.duration * 60); // duration in seconds

    useEffect(() => {
        if (timeLeft <= 0) {
            handleSubmitExam(); // auto-submit when time runs out
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);





    const handleAnswerSelect = (optionIndex: number) => {
        setAnswers(prev => ({
            ...prev,
            [currentQuestion]: optionIndex
        }))
    }

    const handleFlagQuestion = () => {
        setFlaggedQuestions(prev => ({
            ...prev,
            [currentQuestion]: !prev[currentQuestion]
        }))
    }

    const handleQuestionNavigation = (questionIndex: number) => {
        setCurrentQuestion(questionIndex)
        setIsMobileSidebarOpen(false) // Close sidebar on mobile after navigation
    }

    const handleAutoSubmit = () => {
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


    // ✅ State to track direction
    const [direction, setDirection] = useState(0);

    const handleNext = () => {
        if (currentQuestion < examData.totalQuestions - 1) {
            setDirection(1); // moving forward
            setCurrentQuestion(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (currentQuestion > 0) {
            setDirection(-1); // moving backward
            setCurrentQuestion(prev => prev - 1);
        }
    };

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
    };


    return (
        <div className="flex flex-col lg:flex-row h-screen bg-slate-50 relative">
            {/* Mobile Header */}
            <div className="lg:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsMobileSidebarOpen((v) => !v)}
                    >
                        {isMobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </Button>
                    <Icons.logo />
                </div>

                <div className="flex items-center space-x-2">
                    <div
                        className={`shrink-0 text-sm font-semibold px-3 py-1 rounded-md
        ${timeLeft <= 300 ? "bg-red-100 text-red-700 animate-shake" : "bg-slate-100 text-slate-700"}`}
                    >
                        ⏳ {formatTime(timeLeft)}
                    </div>
                </div>
            </div>

            {/* Sidebar - Mobile overlay + Desktop rail */}
            <div
                className={`
    fixed inset-0 z-50 bg-white shadow-sm transition-all duration-300 ease-in-out
    ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"}
    lg:static lg:translate-x-0 lg:flex lg:flex-col lg:border-r lg:border-slate-200 lg:h-full
    ${isDesktopSidebarOpen ? "lg:w-72" : "lg:w-20"}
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
      ${isDesktopSidebarOpen ? "space-x-3 justify-start" : "justify-center"}
    `}
                        >
                            {/* Avatar */}
                            {user?.image ? (
                                <img
                                    src={user.image}
                                    alt={`${user.firstName} ${user.lastName}`}
                                    className="h-10 w-10 rounded-full object-cover flex-shrink-0"
                                />
                            ) : (
                                <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center flex-shrink-0">
                                    <span className="text-white font-medium">
                                        {`${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase()}
                                    </span>
                                </div>
                            )}

                            {/* User Info (only when sidebar expanded) */}
                            {isDesktopSidebarOpen && (
                                <div>
                                    <h3 className="font-semibold text-slate-800">
                                        {user?.firstName} {user?.lastName}
                                    </h3>
                                    <p className="text-xs text-slate-600">
                                        Student ID: {user?.studentId ?? "N/A"}
                                    </p>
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
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Desktop Header */}
                <div className="hidden lg:flex bg-white border-b border-slate-200 p-4 items-center justify-between">
                    <div className="flex items-center space-x-2">
                        {/* Desktop rail toggle */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="mr-2"
                            onClick={() => setIsDesktopSidebarOpen((v) => !v)}
                            title={isDesktopSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                        >
                            {isDesktopSidebarOpen ? (
                                <ChevronLeft className="h-5 w-5 text-slate-600" />
                            ) : (
                                <ChevronRight className="h-5 w-5 text-slate-600" />
                            )}
                        </Button>





                        <span className="ml-3 text-sm text-slate-600">
                            Question {currentQuestion + 1} of {examData.totalQuestions}
                        </span>
                    </div>

                    {/* Timer */}
                    <div
                        className={`shrink-0 text-shadow-xlg font-semibold px-3 py-1 rounded-md shadow-sm
      ${timeLeft <= 300 ? "bg-red-100 text-red-700 animate-shake" : "bg-slate-100 text-slate-700"}`}
                    >
                        ⏳ {formatTime(timeLeft)}
                    </div>

                    <div className="flex items-center space-x-4">
                        <Button
                            variant={flaggedQuestions[currentQuestion] ? "default" : "outline"}
                            size="sm"
                            onClick={handleFlagQuestion}
                            className={flaggedQuestions[currentQuestion] ? "bg-yellow-500 hover:bg-yellow-600" : ""}
                        >
                            <Flag className="h-4 w-4 mr-2" />
                            {flaggedQuestions[currentQuestion] ? "Flagged" : "Flag Question"}
                        </Button>
                    </div>
                </div>


                {/* Question & Grid side by side */}
                <div className="flex-1 overflow-y-auto p-4 lg:p-6">
                    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left - Question Card */}
                        <div className="lg:col-span-2 flex flex-col space-y-6">
                            <div className="relative w-full flex-1 group overflow-hidden">
                                {/* 🔥 Question Slide Area */}
                                <AnimatePresence mode="wait" custom={direction}>
                                    <motion.div
                                        key={currentQuestion}
                                        custom={direction}
                                        variants={variants}
                                        initial="enter"
                                        animate="center"
                                        exit="exit"
                                        transition={{ duration: 0.35, ease: "easeInOut" }}
                                        drag="x"
                                        dragConstraints={{ left: 0, right: 0 }}
                                        dragElastic={0.2}
                                        onDragEnd={(e, info) => {
                                            if (info.offset.x < -100 && currentQuestion < examData.totalQuestions - 1) {
                                                handleNext();
                                            } else if (info.offset.x > 100 && currentQuestion > 0) {
                                                handlePrev();
                                            }
                                        }}
                                    >
                                        {/* Question Card */}
                                        <Card className="w-full">
                                            <CardHeader className="pb-4 space-y-3">
                                                {/* 🔹 Question Number */}
                                                <AnimatePresence mode="wait">
                                                    <motion.div
                                                        key={currentQuestion}
                                                        initial={{ y: -10, opacity: 0, scale: 0.9 }}
                                                        animate={{ y: 0, opacity: 1, scale: 1 }}
                                                        exit={{ y: 10, opacity: 0, scale: 0.9 }}
                                                        transition={{ duration: 0.25, ease: "easeOut" }}
                                                        className="w-fit px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md font-medium text-lg shadow-sm ring-1 ring-blue-200"
                                                    >
                                                        Question {currentQuestion + 1}
                                                    </motion.div>
                                                </AnimatePresence>

                                                {/* 🔹 Question Text */}
                                                <CardTitle className="text-lg lg:text-xl text-slate-800 leading-relaxed font-medium">
                                                    {examData.questions[currentQuestion].text}
                                                </CardTitle>
                                            </CardHeader>

                                            <CardContent className="space-y-3 lg:space-y-4">
                                                {examData.questions[currentQuestion].options.map((option, i) => {
                                                    const isSelected = answers[currentQuestion] === i;

                                                    return (
                                                        <motion.div
                                                            key={i}
                                                            onClick={() => handleAnswerSelect(i)}
                                                            whileTap={{ scale: 0.97 }}
                                                            animate={
                                                                isSelected
                                                                    ? { scale: 1.02, boxShadow: "0px 4px 12px rgba(37, 99, 235, 0.2)" }
                                                                    : { scale: 1, boxShadow: "0px 0px 0px rgba(0,0,0,0)" }
                                                            }
                                                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                                            className={`
                  p-4 border rounded-lg cursor-pointer transition-all
                  ${isSelected
                                                                    ? "border-blue-600 bg-blue-50 ring-2 ring-blue-100"
                                                                    : "border-slate-300 hover:border-blue-400 hover:bg-slate-50"
                                                                }
                `}
                                                        >
                                                            <div className="flex items-start">
                                                                {/* ✅ Animated Letter Circle */}
                                                                <motion.div
                                                                    animate={
                                                                        isSelected
                                                                            ? { scale: 1.2, backgroundColor: "#2563eb", color: "#fff" }
                                                                            : { scale: 1, backgroundColor: "#f1f5f9", color: "#475569" }
                                                                    }
                                                                    transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                                                    className="h-8 w-8 rounded-full flex items-center justify-center mr-4 flex-shrink-0"
                                                                >
                                                                    {String.fromCharCode(65 + i)} {/* A, B, C, D */}
                                                                </motion.div>

                                                                {/* ✅ Option Text */}
                                                                <span className="text-slate-800 text-sm lg:text-base leading-relaxed">
                                                                    {option}
                                                                </span>
                                                            </div>
                                                        </motion.div>
                                                    );
                                                })}
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                </AnimatePresence>

                                {/* ◀ Floating Prev */}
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

                                {/* ▶ Floating Next */}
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



                            {/* 🚀 Desktop Navigation (moved here) */}
                            <div className="hidden lg:flex items-center justify-between">
                                <Button
                                    variant="outline"
                                    onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
                                    disabled={currentQuestion === 0}
                                >
                                    <ChevronLeft className="h-4 w-4 mr-2" />
                                    Previous
                                </Button>

                                <span className="text-sm text-slate-600">
                                    {currentQuestion + 1} / {examData.totalQuestions}
                                </span>

                                <Button
                                    onClick={() => setCurrentQuestion(prev => Math.min(examData.totalQuestions - 1, prev + 1))}
                                    disabled={currentQuestion === examData.totalQuestions - 1}
                                >
                                    Next
                                    <ChevronRight className="h-4 w-4 ml-2" />
                                </Button>
                            </div>
                        </div>

                        {/* Right - Progress + Grid (Desktop) */}
                        <div className="hidden lg:flex flex-col space-y-6 lg:sticky lg:top-0 self-start">
                            {/* Progress */}
                            <div>
                                <div className="flex justify-between text-sm text-slate-600 mb-1">
                                    <span>Progress</span>
                                    <span>{Object.keys(answers).length}/{examData.totalQuestions}</span>
                                </div>
                                {/* Progress bar */}
                                <Progress
                                    value={progress}
                                    className="h-2 [&>div]:bg-blue-600 [&>div]:transition-all [&>div]:duration-500"
                                />

                            </div>

                            {/* Grid of Questions */}
                            <div>
                                {/* <h3 className="font-semibold text-slate-800 mb-4">Questions</h3> */}
                                <div className="grid grid-cols-5 gap-1">
                                    {examData.questions.map((_, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleQuestionNavigation(index)}
                                            className={`
            h-10 w-10 rounded-lg flex items-center justify-center text-sm font-medium transition-all
            ${currentQuestion === index
                                                    ? 'bg-blue-600 text-white shadow-lg transform scale-105'
                                                    : answers[index] !== undefined
                                                        ? 'bg-green-100 text-green-800 border border-green-300'
                                                        : 'bg-white text-slate-700 border border-slate-300 hover:border-blue-400'
                                                }
            ${flaggedQuestions[index] ? 'ring-2 ring-yellow-400' : ''}
          `}
                                        >
                                            {index + 1}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Submit Button */}
                            <Button
                                className="w-full bg-blue-600 hover:bg-red-700"
                                onClick={handleSubmitExam}
                            >
                                Submit Exam
                            </Button>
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

            {/* Slide-over Drawer - Mobile Question Grid */}
            <div className={`fixed inset-0 z-50 transition-transform duration-300 lg:hidden
  ${isGridDrawerOpen ? "translate-x-0" : "translate-x-full"}`}>
                {/* Overlay */}
                <div
                    className="absolute inset-0 bg-black bg-opacity-50"
                    onClick={() => setIsGridDrawerOpen(false)}
                />
                {/* Drawer Panel */}
                <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-lg p-6 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-slate-800">Questions</h3>
                        <Button variant="ghost" size="icon" onClick={() => setIsGridDrawerOpen(false)}>
                            <X className="h-5 w-5" />
                        </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        <div className="grid grid-cols-5 gap-2">
                            {examData.questions.map((_, index) => (
                                <button
                                    key={index}
                                    onClick={() => {
                                        handleQuestionNavigation(index);
                                        setIsGridDrawerOpen(false);
                                    }}
                                    className={`
              h-10 w-10 rounded-lg flex items-center justify-center text-sm font-medium transition-all
              ${currentQuestion === index
                                            ? "bg-blue-600 text-white shadow-lg transform scale-105"
                                            : answers[index] !== undefined
                                                ? "bg-green-100 text-green-800 border border-green-300"
                                                : "bg-white text-slate-700 border border-slate-300 hover:border-blue-400"}
              ${flaggedQuestions[index] ? "ring-2 ring-yellow-400" : ""}`}
                                >
                                    {index + 1}
                                </button>
                            ))}
                        </div>
                    </div>

                    <Button className="mt-6 w-full bg-blue-600 hover:bg-blue-700" onClick={handleSubmitExam}>
                        Submit Exam
                    </Button>
                </div>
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
                            Are you sure you want to submit your exam? You have answered {Object.keys(answers).length} out of {examData.totalQuestions} questions.
                            This action cannot be undone.
                        </p>
                        <div className="flex space-x-3 justify-end">
                            <Button
                                variant="outline"
                                onClick={() => setShowSubmitConfirm(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={confirmSubmit}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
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