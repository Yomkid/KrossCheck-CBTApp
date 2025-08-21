'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Clock, BookOpen, User, ChevronLeft, ChevronRight, Flag } from 'lucide-react'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import ProtectedRoute from '@/components/ProtectedRoute'

// Mock data - replace with API call
const examData = {
    id: '1',
    title: 'Physics Final Examination',
    subject: 'Physics 101',
    duration: 120, // minutes
    totalQuestions: 25,
    questions: Array(25).fill(0).map((_, i) => ({
        id: i + 1,
        text: `Question ${i + 1}: In computer architecture, what is the primary purpose of pipelining in a CPU, and how does it improve performance?`,
        options: [
            'To increase the clock speed of the CPU',
            'To allow multiple instructions to be executed simultaneously by dividing them into stages',
            'To simplify the design of the CPU by reducing the number of components',
            'To reduce the power consumption of the CPU'],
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

    // Show loading state while checking authentication
    if (isLoading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Icons.spinner className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        )
    }

    // Mock timer - replace with real implementation
    // useEffect(() => {
    //   const timer = setInterval(() => {
    //     setTimeRemaining(prev => Math.max(0, prev - 1))
    //   }, 1000)
    //   return () => clearInterval(timer)
    // }, [])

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
    }

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    const progress = (Object.keys(answers).length / examData.totalQuestions) * 100

    return (
        <div className="flex h-screen bg-slate-50">
            {/* Sidebar */}
            <div className="w-80 bg-white border-r border-slate-200 flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-slate-200">
                    <div className="flex items-center space-x-3 mb-6">
                        <Icons.logo />
                    </div>

                    {/* User Profile */}
                    <div className="flex items-center space-x-3 p-4 bg-slate-50 rounded-lg">
                        <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center">
                            <span className="text-white font-medium">JD</span>
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-800">John Doe</h3>
                            <p className="text-sm text-slate-600">Student ID: 123456</p>
                        </div>
                    </div>
                </div>

                {/* Exam Info */}
                <div className="p-6 border-b border-slate-200">
                    <div className="flex items-center space-x-2 text-slate-600 mb-4">
                        <BookOpen className="h-5 w-5" />
                        <span className="font-medium">{examData.subject}</span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-800 mb-2">{examData.title}</h2>




                </div>



                {/* Footer */}
                <div className="p-6 border-t border-slate-200">
                    <Button
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        onClick={() => {/* Handle exam submission */ }}
                    >
                        Submit Exam
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="bg-white border-b border-slate-200 p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <Button variant="outline" size="sm" onClick={() => router.back()}>
                            <ChevronLeft className="h-4 w-4 mr-2" />
                            Back to Dashboard
                        </Button>
                        <span className="text-sm text-slate-600">
                            Question {currentQuestion + 1} of {examData.totalQuestions}
                        </span>
                    </div>


                    <div className="flex items-center space-x-4">
                        {/* Timer */}
                        <div className="flex items-center space-x-2 p-3 bg-red-50 rounded-lg mb-4">
                            <Clock className="h-5 w-5 text-red-600" />
                            <span className="font-semibold text-red-600">{formatTime(timeRemaining)}</span>
                            <span className="text-sm text-red-600">remaining</span>
                        </div>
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

                {/* Main Layout Container */}
                <div className="flex w-full h-full">
                    {/* Question Content (centered) */}
                    <div className="flex-1 flex justify-center items-start p-6">
                        <Card className="w-full max-w-4xl">
                            <CardHeader>
                                <CardTitle className="text-xl text-slate-800">
                                    {examData.questions[currentQuestion].text}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {examData.questions[currentQuestion].options.map((option, optionIndex) => (
                                    <div
                                        key={optionIndex}
                                        onClick={() => handleAnswerSelect(optionIndex)}
                                        className={`
              p-4 border rounded-lg cursor-pointer transition-all
              ${answers[currentQuestion] === optionIndex
                                                ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-100'
                                                : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'}
            `}
                                    >
                                        <div className="flex items-center">
                                            <div className={`
                h-8 w-8 rounded-full flex items-center justify-center mr-4
                ${answers[currentQuestion] === optionIndex
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-slate-100 text-slate-600'}
              `}>
                                                {String.fromCharCode(65 + optionIndex)}
                                            </div>
                                            <span className="text-slate-800">{option}</span>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                            {/* Navigation */}
                            <div className="bg-white border-t border-slate-200 p-4">
                                <div className="max-w-4xl mx-auto flex items-center justify-between">
                                    <Button
                                        variant="outline"
                                        onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
                                        disabled={currentQuestion === 0}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-2" />
                                        Previous
                                    </Button>

                                    <div className="flex items-center space-x-2">
                                        <span className="text-sm text-slate-600">
                                            {currentQuestion + 1} / {examData.totalQuestions}
                                        </span>
                                    </div>

                                    <Button
                                        onClick={() => setCurrentQuestion(prev => Math.min(examData.totalQuestions - 1, prev + 1))}
                                        disabled={currentQuestion === examData.totalQuestions - 1}
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4 ml-2" />
                                    </Button>
                                </div>
                            </div>
                        </Card>

                    </div>

                    {/* Question Grid (right side) */}
                    <div className="w-80 p-6 overflow-y-auto border-l border-slate-200">
                        <h3 className="font-semibold text-slate-800 mb-4">Questions</h3>
                        {/* Progress */}
                        <div className="mb-2">
                            <div className="flex justify-between text-sm text-slate-600 mb-1">
                                <span>Progress</span>
                                <span>{Object.keys(answers).length}/{examData.totalQuestions}</span>
                            </div>
                            <Progress value={progress} className="h-2" />
                        </div>
                        <div className="grid grid-cols-5 gap-2">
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
                                                : 'bg-white text-slate-700 border border-slate-300 hover:border-blue-400'}
            ${flaggedQuestions[index] ? 'ring-2 ring-yellow-400' : ''}
          `}
                                >
                                    {index + 1}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>



            </div>
        </div>
    )
}