'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { attemptsService } from '@/lib/services/attempts.service';
import { examsService } from '@/lib/services/exams.service';
import { answersService } from '@/lib/services/answers.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Flag,
    Loader2,
    Send,
    AlertCircle,
} from 'lucide-react';
import { questionsService } from '@/lib/services/questions.service';

export default function ExamAttemptPage() {
    const params = useParams();
    const router = useRouter();
    const examId = params.examId as string;
    const attemptId = params.attemptId as string;
    const { org: activeOrg, user } = useAuth();
    const { toast } = useToast();

    const [attempt, setAttempt] = useState<any>(null);
    const [exam, setExam] = useState<any>(null);
    const [questions, setQuestions] = useState<any[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
    const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(new Set());
    const [isQuestionsOpen, setIsQuestionsOpen] = useState(false);
    const [showSubmitModal, setShowSubmitModal] = useState(false);


    if (!activeOrg?.id) {
        throw new Error('Organization not selected');
    }

    useEffect(() => {
        if (activeOrg?.id) {
            loadExamData();
        }
    }, [activeOrg?.id, examId, attemptId]);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (attempt?.status === 'IN_PROGRESS' && exam?.duration) {
            const updateTimeRemaining = () => {
                const startedAt = new Date(attempt.startedAt);
                const endTime = new Date(startedAt.getTime() + exam.duration * 60000);
                const now = new Date();
                const remainingMs = endTime.getTime() - now.getTime();

                if (remainingMs <= 0) {
                    setTimeRemaining(0);
                    handleAutoSubmit();
                } else {
                    setTimeRemaining(remainingMs);
                }
            };

            updateTimeRemaining();
            timer = setInterval(updateTimeRemaining, 1000);
        }

        return () => {
            if (timer) clearInterval(timer);
        };
    }, [attempt, exam]);

    const loadExamData = async () => {
        try {
            setLoading(true);
            const [attemptData, examData, answersData] = await Promise.all([
                attemptsService.getAttempt(activeOrg?.id, examId, attemptId),
                examsService.getOne(activeOrg?.id, examId),
                answersService.listAttemptAnswers(activeOrg?.id, examId, attemptId)
            ]);

            setAttempt(attemptData);
            setExam(examData);
            setAnswers(answersData);

            const questionIds = examData.questions.map((eq: any) =>
                eq.question?.id || eq.questionId
            ).filter(Boolean);

            const questionsWithOptions = await Promise.all(
                questionIds.map(async (questionId: string) => {
                    try {
                        const questionDetail = await questionsService.getOne(activeOrg?.id, questionId);
                        return questionDetail;
                    } catch (error) {
                        console.error(`Error loading question ${questionId}:`, error);
                        return null;
                    }
                })
            );

            const validQuestions = questionsWithOptions.filter(q => q !== null);
            setQuestions(validQuestions);

            if (attemptData.status === 'COMPLETED') {
                toast({
                    title: "Exam already completed",
                    description: "This exam attempt has already been submitted.",
                    variant: "default"
                });
                router.push(`/dashboard/exams/${examId}/attempts/${attemptId}`);
            }

        } catch (error: any) {
            console.error('Error loading exam data:', error);
            toast({
                title: "Error loading exam",
                description: error.response?.data?.message || 'Failed to load exam data',
                variant: "destructive"
            });
            router.push(`/dashboard/exams/${examId}`);
        } finally {
            setLoading(false);
        }
    };

    const handleAutoSubmit = async () => {
        try {
            await attemptsService.completeAttempt(activeOrg?.id, examId, attemptId);
            toast({
                title: "Time's up!",
                description: "Your exam has been automatically submitted.",
                className: "bg-blue-50 text-blue-800 border-blue-200"
            });
            router.push(`/dashboard/exams/${examId}/attempts/${attemptId}`);
        } catch (error) {
            console.error('Error auto-submitting:', error);
        }
    };

    // Add this state to your component

    // Updated handleSubmitExam function
    const handleSubmitExam = async () => {
        try {
            setSubmitting(true);
            await attemptsService.completeAttempt(activeOrg?.id, examId, attemptId);

            toast({
                title: "Exam submitted successfully!",
                description: "Your answers have been submitted for grading.",
                className: "bg-green-50 text-green-800 border-green-200"
            });

            router.push(`/dashboard/exams/${examId}/attempts/${attemptId}`);
        } catch (error: any) {
            console.error('Error submitting exam:', error);
            toast({
                title: "Error submitting exam",
                description: error.response?.data?.message || 'Failed to submit exam',
                variant: "destructive"
            });
        } finally {
            setSubmitting(false);
            setShowSubmitModal(false);
        }
    };



    const handleAnswerSelect = async (selectedAnswer: string) => {
        try {
            // Update UI immediately without waiting for API
            const dto = {
                questionId: currentQuestion.id,
                response: selectedAnswer
            };

            // Submit in background without blocking UI
            answersService.submitAnswer(
                activeOrg.id,
                examId,
                attemptId,
                dto
            ).then(async () => {
                // Update answers in background
                const updatedAnswers = await answersService.listAttemptAnswers(activeOrg.id, examId, attemptId);
                setAnswers(updatedAnswers);
            }).catch(error => {
                console.error('Error saving answer:', error);
                // Silent fail - user doesn't need to know about background sync errors
            });

        } catch (error: any) {
            console.error('Error preparing answer:', error);
            // Silent error handling for better UX
        }
    };

    const toggleFlagQuestion = () => {
        if (!currentQuestion) return;

        setFlaggedQuestions(prev => {
            const newSet = new Set(prev);
            if (newSet.has(currentQuestion.id)) {
                newSet.delete(currentQuestion.id);
            } else {
                newSet.add(currentQuestion.id);
            }
            return newSet;
        });
    };

    const getCurrentAnswer = (questionId: string) => {
        return answers.find(answer => answer.questionId === questionId);
    };

    const formatTimeRemaining = (ms: number) => {
        const minutes = Math.floor(ms / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const navigateToQuestion = (index: number) => {
        if (index >= 0 && index < questions.length) {
            setCurrentQuestionIndex(index);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
                    <p className="text-gray-600">Loading exam...</p>
                </div>
            </div>
        );
    }

    if (!attempt || !exam) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Exam not found</h1>
                    <p className="text-gray-600 mb-4">The exam you're trying to access doesn't exist.</p>
                    <Button onClick={() => router.push('/dashboard')}>
                        Return to Dashboard
                    </Button>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = currentQuestion ? getCurrentAnswer(currentQuestion.id) : null;
    const isFlagged = currentQuestion && flaggedQuestions.has(currentQuestion.id);

    // Helper: Returns color based on progress
    const getProgressColor = (percent: number) => {
        if (percent < 40) return 'rgba(239,68,68,1), rgba(239,68,68,0.9)'; // red
        if (percent < 70) return 'rgba(234,179,8,1), rgba(234,179,8,0.9)'; // yellow
        return 'rgba(34,197,94,1), rgba(34,197,94,0.9)'; // green
    };




    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            {/* Header */}
            <div className="bg-white/80 backdrop-blur-sm border-b border-blue-200 sticky top-0 z-50">
                <div className="container mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Button
                                variant="ghost"
                                onClick={() => router.push(`/dashboard/exams/${examId}`)}
                                className="hover:bg-blue-100"
                            >
                                <ChevronLeft className="h-4 w-4 mr-2" />
                                Exit Exam
                            </Button>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">{exam.title}</h1>
                                <p className="text-gray-600 text-sm">Exam Attempt • {user?.firstName} {user?.lastName}</p>

                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            {timeRemaining !== null && (
                                <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono font-bold ${timeRemaining < 300000 ? 'bg-red-100 text-red-800 animate-pulse' : 'bg-blue-100 text-blue-800'
                                    }`}>
                                    <Clock className="h-5 w-5" />
                                    <span className="text-lg">{formatTimeRemaining(timeRemaining)}</span>
                                </div>
                            )}

                            <Button
                                onClick={() => setShowSubmitModal(true)}
                                disabled={submitting}
                                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-red-700 hover:to-red-700 text-white shadow-lg"
                                size="lg"
                            >
                                {submitting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Send className="h-4 w-4 mr-2" />
                                )}
                                Submit Exam
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-6 py-3">
                {/* Progress Bar */}
                <div className="mb-3">
                    {/* Text above bar */}
                    {/* <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span className="font-medium">
                            Question {currentQuestionIndex + 1} of {questions.length}
                        </span>
                        <span className="font-medium">
                            {answers.length} answered
                        </span>
                    </div> */}

                    {/* Dynamic Progress Bar */}
                    <div className="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div
                            className="absolute top-0 left-0 h-full rounded-full transition-all duration-500 ease-in-out"
                            style={{
                                width: `${(answers.length / questions.length) * 100}%`,
                                background: `linear-gradient(90deg,
          ${getProgressColor(((answers.length) / questions.length) * 100)}
        )`,
                            }}
                        ></div>

                        {/* Text inside bar */}
                        <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white drop-shadow-sm">
                            {Math.round(((answers.length) / questions.length) * 100)}%
                        </div>
                    </div>
                </div>


                <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                    {/* Main Content Area */}
                    <div className="xl:col-span-3 space-y-6">
                        {currentQuestion ? (
                            <>
                                {/* Question Card */}
                                <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
                                    <CardHeader className="pb-4">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-3 flex-1">
                                                <div className="flex items-center gap-3">
                                                    <Badge variant="outline" className="text-sm font-semibold bg-blue-100 text-blue-800">
                                                        Question {currentQuestionIndex + 1}
                                                    </Badge>
                                                    <Badge variant={
                                                        currentQuestion.difficulty === 'EASY' ? 'success' :
                                                            currentQuestion.difficulty === 'MEDIUM' ? 'warning' : 'destructive'
                                                    }>
                                                        {currentQuestion.difficulty}
                                                    </Badge>
                                                    <Badge variant="secondary" className="text-sm">
                                                        {currentQuestion.points || 1} pts
                                                    </Badge>
                                                    {currentQuestionIndex + 1} of {questions.length}
                                                    {isFlagged && (
                                                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                                                            <Flag className="h-3 w-3 mr-1 fill-yellow-500" />
                                                            Flagged
                                                        </Badge>
                                                    )}
                                                </div>

                                                {/* Question Text and Media */}
                                                <div className="space-y-4">
                                                    <CardTitle className="text-2xl leading-relaxed text-gray-900">
                                                        {currentQuestion.text}
                                                    </CardTitle>

                                                    {/* Question Media/Image */}
                                                    {currentQuestion.media?.url && (
                                                        <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 question-media-container">
                                                            <div className="flex items-center gap-2 mb-3">
                                                                <span className="text-sm font-medium text-gray-700">Question Media:</span>
                                                                <Badge variant="outline" className="text-xs">
                                                                    {currentQuestion.media.type || 'Image'}
                                                                </Badge>
                                                            </div>
                                                            <div className="flex justify-center">
                                                                <img
                                                                    src={currentQuestion.media.url}
                                                                    alt={currentQuestion.media.caption || "Question media"}
                                                                    className="max-w-full h-auto max-h-80 rounded-lg object-contain border shadow-sm question-media"
                                                                    onError={(e) => {
                                                                        // Hide the entire media container if image fails to load
                                                                        const container = e.currentTarget.closest('.question-media-container');
                                                                        if (container) {
                                                                            (container as HTMLElement).style.display = 'none';
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                            {currentQuestion.media.caption && (
                                                                <p className="text-sm text-gray-600 text-center mt-2">
                                                                    {currentQuestion.media.caption}
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={toggleFlagQuestion}
                                                className={isFlagged ? "text-yellow-600 hover:text-yellow-700" : "text-gray-400 hover:text-yellow-600"}
                                            >
                                                <Flag className={`h-5 w-5 ${isFlagged ? 'fill-yellow-500' : ''}`} />
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                        {/* Navigation Arrows for Mobile */}
                                        <div className="flex xl:hidden justify-between items-center mb-4">
                                            <Button
                                                variant="outline"
                                                onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                                                disabled={currentQuestionIndex === 0}
                                                className="gap-2"
                                            >
                                                <ChevronLeft className="h-4 w-4" />
                                                Previous
                                            </Button>
                                            <Button
                                                onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                                                disabled={currentQuestionIndex === questions.length - 1}
                                                className="gap-2"
                                            >
                                                Next
                                                <ChevronRight className="h-4 w-4" />
                                            </Button>
                                        </div>

                                        {/* Options List - Vertical */}
                                        {currentQuestion.options && currentQuestion.options.length > 0 && (
                                            <div className="space-y-3">
                                                <div className="space-y-3">
                                                    {currentQuestion.options.map((option: any) => {
                                                        const isSelected = currentAnswer?.response === option.key;
                                                        return (
                                                            <button
                                                                key={option.key}
                                                                onClick={() => handleAnswerSelect(option.key)}
                                                                className={`
                                    w-full text-left p-4 rounded-lg border-2 transition-all duration-150
                                    hover:shadow-md hover:border-blue-300 hover:bg-blue-50
                                    ${isSelected
                                                                        ? 'border-blue-500 bg-blue-50 shadow-md'
                                                                        : 'border-gray-200 bg-white'
                                                                    }
                                    cursor-pointer
                                `}
                                                            >
                                                                <div className="flex items-start gap-4">
                                                                    <div className={`
                                        flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full font-bold
                                        ${isSelected
                                                                            ? 'bg-blue-600 text-white'
                                                                            : 'bg-gray-100 text-gray-700 border border-gray-300'
                                                                        }
                                    `}>
                                                                        {option.key}
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="font-medium text-gray-900 break-words">
                                                                            {option.text}
                                                                        </div>
                                                                        {/* Option Media/Image */}
                                                                        {option.media?.url && (
                                                                            <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200 option-media-container">
                                                                                <div className="flex justify-center">
                                                                                    <img
                                                                                        src={option.media.url}
                                                                                        alt={option.media.caption || `Option ${option.key} media`}
                                                                                        className="max-w-full h-auto max-h-32 rounded-lg object-contain border option-media"
                                                                                        onError={(e) => {
                                                                                            // Hide the entire option media container if image fails to load
                                                                                            const container = e.currentTarget.closest('.option-media-container');
                                                                                            if (container) {
                                                                                                (container as HTMLElement).style.display = 'none';
                                                                                            }
                                                                                        }}
                                                                                    />
                                                                                </div>
                                                                                {option.media.caption && (
                                                                                    <p className="text-xs text-gray-600 text-center mt-2">
                                                                                        {option.media.caption}
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                {/* Navigation Buttons */}
                                <div className="hidden xl:flex justify-between items-center">
                                    <Button
                                        variant="outline"
                                        onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                                        disabled={currentQuestionIndex === 0}
                                        className="gap-2 px-6 py-3"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Previous Question
                                    </Button>

                                    <Button
                                        onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                                        disabled={currentQuestionIndex === questions.length - 1}
                                        className="gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                                    >
                                        Next Question
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <Card>
                                <CardContent className="text-center py-12">
                                    <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500 text-lg">No questions available for this exam.</p>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Questions Navigation Sidebar */}
                    <div className="xl:col-span-1 space-y-6">

                        {/* Floating Button for Mobile */}
                        <div className="xl:hidden fixed bottom-6 right-6 z-50">
                            <Button
                                onClick={() => setIsQuestionsOpen(!isQuestionsOpen)}
                                className="h-14 w-14 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110"
                                size="icon"
                            >
                                <div className="flex flex-col items-center">
                                    <span className="text-xs font-bold text-white">{currentQuestionIndex + 1}</span>
                                    <span className="text-xs text-white">/{questions.length}</span>
                                </div>
                            </Button>
                        </div>

                        {/* Questions Card */}
                        <div className={`xl:sticky xl:top-24 transition-all duration-300 ${isQuestionsOpen ? 'fixed inset-4 z-40 bg-black/50 backdrop-blur-sm xl:bg-transparent xl:backdrop-blur-0' : ''}`}>
                            <Card className={`
        shadow-2xl border-2 border-blue-200/50 bg-white/95 backdrop-blur-sm
        transition-all duration-300
        ${isQuestionsOpen
                                    ? 'fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-11/12 max-w-md max-h-[80vh] overflow-hidden z-50'
                                    : 'xl:block hidden'
                                }
    `}>
                                {/* Header with close button for mobile */}
                                <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white relative">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-lg font-semibold">
                                            <div className="flex items-center gap-2">
                                                <span>Questions</span>
                                                <Badge variant="secondary" className="bg-white/20 text-white border-0">
                                                    {answers.length}/{questions.length}
                                                </Badge>
                                            </div>
                                        </div>
                                        {/* Close button for mobile */}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setIsQuestionsOpen(false)}
                                            className="xl:hidden text-white hover:bg-white/20 rounded-full h-8 w-8 p-0"
                                        >
                                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </Button>
                                    </div>
                                </div>

                                <CardContent className="p-4 overflow-y-auto">
                                    {/* 5 questions per row grid */}
                                    <div className="grid grid-cols-5 gap-2">
                                        {questions.map((question, index) => {
                                            const answer = getCurrentAnswer(question.id);
                                            const isFlagged = flaggedQuestions.has(question.id);
                                            const isCurrent = index === currentQuestionIndex;

                                            return (
                                                <button
                                                    key={question.id}
                                                    onClick={() => {
                                                        navigateToQuestion(index);
                                                        setIsQuestionsOpen(false); // Close on mobile after selection
                                                    }}
                                                    className={`
                                relative aspect-square rounded font-medium transition-all duration-200
                                flex items-center justify-center text-sm
                                group hover:scale-105 active:scale-95
                                ${isCurrent
                                                            ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg scale-105 ring-2 ring-blue-300 ring-offset-1'
                                                            : answer
                                                                ? 'bg-green-500 text-white shadow-md hover:bg-green-600 hover:shadow-lg'
                                                                : 'bg-white text-gray-700 border border-gray-300 shadow-sm hover:bg-blue-50 hover:border-blue-400 hover:shadow-md'
                                                        }
                                ${isFlagged ? 'ring-2 ring-yellow-400 ring-offset-1' : ''}
                            `}
                                                >
                                                    {index + 1}
                                                    {isFlagged && (
                                                        <Flag className="h-3 w-3 absolute -top-1 -right-1 text-yellow-500 fill-yellow-500" />
                                                    )}
                                                    {/* Hover tooltip for question preview */}
                                                    <div className="absolute bottom-full mb-2 hidden group-hover:block bg-gray-900 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-10">
                                                        Q{index + 1}: {question.text.substring(0, 30)}...
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Quick Stats for Mobile */}
                                    <div className="xl:hidden mt-4 pt-4 border-t border-gray-200">
                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div className="bg-green-50 rounded-lg p-2">
                                                <div className="text-green-600 font-bold">{answers.length}</div>
                                                <div className="text-xs text-green-600">Answered</div>
                                            </div>
                                            <div className="bg-blue-50 rounded-lg p-2">
                                                <div className="text-blue-600 font-bold">{questions.length - answers.length}</div>
                                                <div className="text-xs text-blue-600">Remaining</div>
                                            </div>
                                            <div className="bg-yellow-50 rounded-lg p-2">
                                                <div className="text-yellow-600 font-bold">{flaggedQuestions.size}</div>
                                                <div className="text-xs text-yellow-600">Flagged</div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Backdrop click to close */}
                            {isQuestionsOpen && (
                                <div
                                    className="xl:hidden fixed inset-0 z-30"
                                    onClick={() => setIsQuestionsOpen(false)}
                                />
                            )}
                        </div>

                        {/* Quick Stats */}
                        <Card className="shadow-lg border-green-200">
                            <CardHeader>
                                <CardTitle className="text-sm font-semibold text-gray-700">Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Answered:</span>
                                    <Badge variant="outline" className="bg-green-50 text-green-700">
                                        {answers.length}
                                    </Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Remaining:</span>
                                    <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                        {questions.length - answers.length}
                                    </Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">Flagged:</span>
                                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                                        {flaggedQuestions.size}
                                    </Badge>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {
                showSubmitModal && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="animate-in fade-in-90 zoom-in-95 duration-200">
                            <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-gradient-to-br from-white to-gray-50/80 backdrop-blur-sm">
                                <CardContent className="p-6">
                                    {/* Header Icon */}
                                    <div className="flex justify-center mb-4">
                                        <div className="relative">
                                            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                                </svg>
                                            </div>
                                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Title */}
                                    <h3 className="text-2xl font-bold text-center text-gray-900 mb-2">
                                        Submit Exam?
                                    </h3>

                                    {/* Description */}
                                    <p className="text-gray-600 text-center mb-2">
                                        You're about to submit your exam for grading.
                                    </p>

                                    {/* Stats */}
                                    <div className="bg-blue-50/50 rounded-xl p-4 mb-6 border border-blue-200">
                                        <div className="grid grid-cols-2 gap-4 text-center">
                                            <div>
                                                <div className="text-2xl font-bold text-blue-600">{answers.length}</div>
                                                <div className="text-xs text-blue-600 font-medium">Questions Answered</div>
                                            </div>
                                            <div>
                                                <div className="text-2xl font-bold text-orange-600">{questions.length - answers.length}</div>
                                                <div className="text-xs text-orange-600 font-medium">Questions Remaining</div>
                                            </div>
                                        </div>
                                        {flaggedQuestions.size > 0 && (
                                            <div className="mt-3 pt-3 border-t border-blue-200/50">
                                                <div className="flex items-center justify-center gap-2">
                                                    <Flag className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                                    <span className="text-sm text-yellow-700 font-medium">
                                                        {flaggedQuestions.size} flagged question{flaggedQuestions.size !== 1 ? 's' : ''}
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Warning Message */}
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6">
                                        <div className="flex items-start gap-3">
                                            <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                            </svg>
                                            <div>
                                                <p className="text-sm text-yellow-800 font-medium">
                                                    This action cannot be undone
                                                </p>
                                                <p className="text-xs text-yellow-700 mt-1">
                                                    Once submitted, you cannot modify your answers.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex gap-3">
                                        <Button
                                            variant="outline"
                                            onClick={() => setShowSubmitModal(false)}
                                            disabled={submitting}
                                            className="flex-1 border-gray-300 hover:bg-gray-50 text-gray-700 font-medium"
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            onClick={handleSubmitExam}
                                            disabled={submitting}
                                            className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200"
                                        >
                                            {submitting ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                    Submitting...
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                    Submit Exam
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )
            }
        </div>
    );
}