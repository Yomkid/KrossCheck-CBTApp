// app/dashboard/exams/[examId]/attempt/[attemptId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { attemptsServiceFix } from '@/lib/services/attempts.service.fix';
import { examsService } from '@/lib/services/exams.service';
import { answersService } from '@/lib/services/answers.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EditorContentDisplay } from '@/components/ui/editor-content-display'
import { Progress } from '@/components/ui/progress';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Flag,
    Loader2,
    Send,
    AlertCircle,
    X,
} from 'lucide-react';
import { questionsService } from '@/lib/services/questions.service';
import { AnimatePresence, motion } from 'framer-motion';
import apiClient from '@/lib/api/client';

import { useOfflineStatus } from '@/lib/utils/offlineHandler';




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
    const [showAutoSubmitModal, setShowAutoSubmitModal] = useState(false);
    const [showFloatingNav, setShowFloatingNav] = useState(true);
    const [touchStart, setTouchStart] = useState<number | null>(null);
    const [touchEnd, setTouchEnd] = useState<number | null>(null);

    // Remove the organization requirement check
    // if (!activeOrg?.id) {
    //     throw new Error('Organization not selected');
    // }



    const isOffline = useOfflineStatus((offline) => {
        if (offline) alert("You’re offline — your answers will sync when back online.");
    });



    useEffect(() => {
        loadExamData();
    }, [examId, attemptId]);

    const loadExamData = async () => {
        try {
            setLoading(true);

            // ✅ FIXED: Use safe methods that handle both org and public routes
            const [attemptData, examData, answersData] = await Promise.all([
                attemptsServiceFix.getAttempt(attemptId, activeOrg?.id),
                examsService.safeGetOne(examId, activeOrg?.id),
                loadAnswersData()
            ]);

            setAttempt(attemptData);
            setExam(examData);
            setAnswers(answersData);

            // Load questions
            const questionIds = examData.questions.map((eq: any) =>
                eq.question?.id || eq.questionId
            ).filter(Boolean);

            // const questionsWithOptions = await Promise.all(
            //     questionIds.map(async (questionId: string) => {
            //         try {
            //             const questionDetail = await questionsService.getOne(questionId, activeOrg?.id);
            //             return questionDetail;
            //         } catch (error) {
            //             console.error(`Error loading question ${questionId}:`, error);
            //             return null;
            //         }
            //     })
            // );

            // In your exam attempt page, update the question loading part:
            const questionsWithOptions = await Promise.all(
                questionIds.map(async (questionId: string) => {
                    try {
                        const questionDetail = await questionsService.safeGetOne(questionId, activeOrg?.id);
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

    // ✅ NEW: Helper function to load answers with fallback logic
    // Also update the loadAnswersData function to handle the response format correctly:
    const loadAnswersData = async (): Promise<any[]> => {
        try {
            if (activeOrg?.id) {
                try {
                    const answers = await answersService.listAttemptAnswers(activeOrg.id, examId, attemptId);
                    return answers;
                } catch (error: any) {
                    // If org route fails, try public route
                    if (error.response?.status === 400 || error.response?.status === 404) {
                        const res = await apiClient.get(`/exams/${examId}/attempts/${attemptId}/answers`);
                        return res.data;
                    }
                    throw error;
                }
            } else {
                const res = await apiClient.get(`/exams/${examId}/attempts/${attemptId}/answers`);
                return res.data;
            }
        } catch (error) {
            console.error('Error loading answers:', error);
            return [];
        }
    };

    // ✅ NEW: Load answers using public route
    // const loadAnswersViaPublicRoute = async () => {
    //     try {
    //         const res = await apiClient.get(`/exams/${examId}/attempts/${attemptId}/answers`);
    //         return res.data;
    //     } catch (error) {
    //         console.error('Error loading answers via public route:', error);
    //         return [];
    //     }
    // };

    // Timer effect (keep your existing timer logic)
    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (attempt?.status === 'IN_PROGRESS' && exam?.duration) {
            const updateTimeRemaining = () => {
                const startedAt = new Date(attempt.startedAt);
                const endTime = new Date(startedAt.getTime() + exam.duration * 60000);
                const now = new Date();
                const remainingMs = endTime.getTime() - now.getTime();

                if (remainingMs <= 0 && !showAutoSubmitModal) {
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
    }, [attempt, exam, showAutoSubmitModal]);

    // ✅ FIXED: Handle auto-submit with safe method
    const handleAutoSubmit = async () => {
        try {
            setShowAutoSubmitModal(true);

            setTimeout(async () => {
                try {
                    await attemptsServiceFix.completeAttempt(attemptId, activeOrg?.id);

                    toast({
                        title: "Time's up!",
                        description: "Your exam has been automatically submitted.",
                        className: "bg-blue-50 text-blue-800 border-blue-200"
                    });

                    setTimeout(() => {
                        router.push(`/dashboard/exams/${examId}/attempts/${attemptId}`);
                    }, 2000);

                } catch (error) {
                    console.error('Error auto-submitting:', error);
                    setShowAutoSubmitModal(false);
                    toast({
                        title: "Submission Error",
                        description: "Failed to auto-submit exam. Please try again.",
                        variant: "destructive"
                    });
                }
            }, 3000);
        } catch (error) {
            console.error('Error in auto-submit flow:', error);
        }
    };

    // ✅ FIXED: Handle exam submission with safe method
    const handleSubmitExam = async () => {
        try {
            setSubmitting(true);
            await attemptsServiceFix.completeAttempt(attemptId, activeOrg?.id);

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

    // ✅ FIXED: Handle answer selection with fallback logic
    // In your exam attempt page, update the handleAnswerSelect function:

    const handleAnswerSelect = async (selectedAnswer: string) => {
        try {
            const currentQuestion = questions[currentQuestionIndex];
            if (!currentQuestion) return;

            // Create the DTO in the EXACT format expected by your backend
            const dto = {
                questionId: currentQuestion.id,
                response: {
                    selectedOption: selectedAnswer  // Wrap the answer in an object
                }
            };

            console.log('📤 Submitting answer with DTO:', dto);

            // Optimistically update UI
            // In handleAnswerSelect, when creating tempAnswer:
            const tempAnswer = {
                id: `temp-${Date.now()}`,
                attemptId: attemptId,
                questionId: currentQuestion.id,
                response: { selectedOption: selectedAnswer },  // Keep as object
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // Update local state immediately for better UX
            setAnswers(prev => {
                const existingIndex = prev.findIndex(a => a.questionId === currentQuestion.id);
                if (existingIndex >= 0) {
                    const updated = [...prev];
                    updated[existingIndex] = tempAnswer;
                    return updated;
                } else {
                    return [...prev, tempAnswer];
                }
            });

            // Submit to API
            if (activeOrg?.id) {
                // Use the org-based route
                answersService.submitAnswer(
                    activeOrg.id,
                    examId,
                    attemptId,
                    dto  // Now matches the DTO expected by backend
                ).then((savedAnswer) => {
                    console.log('✅ Answer saved successfully:', savedAnswer);
                    // Refresh answers to get the saved version
                    loadAnswersData().then(updatedAnswers => {
                        setAnswers(updatedAnswers);
                    });
                }).catch(async (error) => {
                    console.error('❌ Error saving answer with org route:', error);

                    // If org route fails, try public route
                    if (error.response?.status === 400 || error.response?.status === 404) {
                        try {
                            // Public route expects the same format
                            const publicResponse = await apiClient.post(
                                `/exams/${examId}/attempts/${attemptId}/answers`,
                                dto  // Same DTO format
                            );
                            console.log('✅ Answer saved via public route:', publicResponse.data);

                            // Refresh answers
                            const updatedAnswers = await loadAnswersData();
                            setAnswers(updatedAnswers);
                        } catch (publicError) {
                            console.error('❌ Error saving answer via public route:', publicError);
                            // Revert optimistic update
                            loadAnswersData().then(updatedAnswers => {
                                setAnswers(updatedAnswers);
                            });

                            toast({
                                title: "Error saving answer",
                                description: "Your answer may not have been saved. Please try again.",
                                variant: "destructive"
                            });
                        }
                    } else {
                        // Revert optimistic update on other errors
                        loadAnswersData().then(updatedAnswers => {
                            setAnswers(updatedAnswers);
                        });

                        toast({
                            title: "Error saving answer",
                            description: "Your answer may not have been saved. Please try again.",
                            variant: "destructive"
                        });
                    }
                });
            } else {
                // No org, use public route directly
                try {
                    const publicResponse = await apiClient.post(
                        `/exams/${examId}/attempts/${attemptId}/answers`,
                        dto  // Same DTO format
                    );
                    console.log('✅ Answer saved via public route:', publicResponse.data);

                    // Refresh answers
                    const updatedAnswers = await loadAnswersData();
                    setAnswers(updatedAnswers);
                } catch (publicError) {
                    console.error('❌ Error saving answer via public route:', publicError);
                    // Revert optimistic update
                    loadAnswersData().then(updatedAnswers => {
                        setAnswers(updatedAnswers);
                    });

                    toast({
                        title: "Error saving answer",
                        description: "Your answer may not have been saved. Please try again.",
                        variant: "destructive"
                    });
                }
            }

        } catch (error: any) {
            console.error('Error in handleAnswerSelect:', error);
        }
    };


    // ✅ NEW: Submit answer using public route
    const submitAnswerViaPublicRoute = async (dto: any) => {
        const res = await apiClient.post(`/exams/${examId}/attempts/${attemptId}/answers`, dto);
        return res.data;
    };

    // Keep all your existing UI helper functions (they remain the same)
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

    // Update the getCurrentAnswer function to handle the object format
    const getCurrentAnswer = (questionId: string) => {
        const answer = answers.find(answer => answer.questionId === questionId);
        if (answer) {
            // Log to see what we're getting
            console.log('🔍 Found answer for question:', questionId, answer);
        }
        return answer;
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

    // Keep all your existing touch and keyboard handlers
    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStart(e.targetTouches[0].clientX);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        setTouchEnd(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = () => {
        if (!touchStart || !touchEnd) return;

        const distance = touchStart - touchEnd;
        const isLeftSwipe = distance > 50;
        const isRightSwipe = distance < -50;

        if (isLeftSwipe && currentQuestionIndex < questions.length - 1) {
            navigateToQuestion(currentQuestionIndex + 1);
        } else if (isRightSwipe && currentQuestionIndex > 0) {
            navigateToQuestion(currentQuestionIndex - 1);
        }

        setTouchStart(null);
        setTouchEnd(null);
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft' && currentQuestionIndex > 0) {
                navigateToQuestion(currentQuestionIndex - 1);
            } else if (e.key === 'ArrowRight' && currentQuestionIndex < questions.length - 1) {
                navigateToQuestion(currentQuestionIndex + 1);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentQuestionIndex, questions.length]);

    // Keep all your existing loading and error states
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

    // ✅ YOUR EXISTING JSX REMAINS EXACTLY THE SAME FROM HERE ON
    // Just copy all your JSX from the previous component - it doesn't need changes




    return (
        <div className="min-h-screen bg-white md:bg-gradient-to-br md:from-blue-50 md:to-indigo-100">
            {isOffline && (
                <div className="bg-yellow-100 text-yellow-800 p-2 text-center">
                    Offline mode — answers will be saved locally
                </div>
            )}
            {/* Mobile-optimized Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-50 md:bg-white/20 md:backdrop-blur-xl md:border-white/30">
                <div className="container mx-auto px-4 py-3">
                    {/* Mobile Layout */}
                    <div className="flex items-center justify-between lg:hidden">
                        {/* Back Button & Title */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push(`/dashboard/exams/${examId}`)}
                                className="hover:bg-gray-100 rounded-full p-2 h-10 w-10 flex-shrink-0"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </Button>

                            <div className="min-w-0 flex-1">
                                <h1 className="text-lg font-semibold text-gray-900 truncate">
                                    {exam.title}
                                </h1>
                                <p className="text-gray-500 text-xs truncate">
                                    Question {currentQuestionIndex + 1} of {questions.length}
                                </p>
                            </div>
                        </div>

                        {/* Timer & Submit */}
                        <div className="flex items-center gap-2 ml-2">
                            {/* Compact Timer */}
                            {timeRemaining !== null && (
                                <div className={`
                                flex items-center gap-1 px-2 py-1.5 rounded-lg font-mono font-medium text-xs
                                border border-gray-200
                                ${timeRemaining < 300000
                                        ? 'bg-red-50 text-red-600'
                                        : 'bg-blue-50 text-blue-600'
                                    }
                            `}>
                                    <Clock className="h-3 w-3 flex-shrink-0" />
                                    <span>{formatTimeRemaining(timeRemaining)}</span>
                                </div>
                            )}

                            {/* Compact Submit Button */}
                            <Button
                                onClick={() => setShowSubmitModal(true)}
                                disabled={submitting}
                                size="sm"
                                className="bg-green-500 hover:bg-green-600 text-white rounded-lg px-3 py-2 h-9"
                            >
                                {submitting ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                    <Send className="h-3 w-3" />
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden lg:flex items-center justify-between">
                        {/* Left Section */}
                        <div className="flex items-center gap-4 flex-1">
                            <Button
                                variant="ghost"
                                onClick={() => router.push(`/dashboard/exams/${examId}`)}
                                className="hover:bg-white/20 rounded-xl px-4 py-2 transition-all duration-200 group"
                            >
                                <ChevronLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                                <span className="font-medium">Exit Exam</span>
                            </Button>

                            <div className="border-l border-white/30 h-8"></div>

                            <div className="flex-1 min-w-0">
                                <h1 className="text-2xl font-bold text-gray-900 truncate">
                                    {exam.title}
                                </h1>
                                <p className="text-gray-600 text-sm">
                                    Exam Attempt • {user?.firstName} {user?.lastName}
                                </p>
                            </div>
                        </div>

                        {/* Right Section */}
                        <div className="flex items-center gap-4">
                            {/* Timer */}
                            {timeRemaining !== null && (
                                <motion.div
                                    animate={timeRemaining < 300000 ? {
                                        scale: [1, 1.02, 1],
                                        boxShadow: [
                                            "0 0 0 0 rgba(239, 68, 68, 0.7)",
                                            "0 0 0 10px rgba(239, 68, 68, 0)",
                                            "0 0 0 0 rgba(239, 68, 68, 0)"
                                        ]
                                    } : {}}
                                    transition={{ duration: 2, repeat: Infinity }}
                                    className={`
                                    flex items-center gap-3 px-4 py-2 rounded-xl font-mono font-bold
                                    backdrop-blur-sm border border-white/30
                                    ${timeRemaining < 300000
                                            ? 'bg-red-500/20 text-red-700'
                                            : 'bg-blue-500/20 text-blue-700'
                                        }
                                    transition-all duration-300
                                `}
                                >
                                    <Clock className={`h-5 w-5 ${timeRemaining < 300000 ? 'animate-pulse' : ''}`} />
                                    <span className="text-lg tracking-tight">
                                        {formatTimeRemaining(timeRemaining)}
                                    </span>

                                    {/* Progress Circle for Last 5 Minutes */}
                                    {timeRemaining < 300000 && (
                                        <div className="relative w-6 h-6">
                                            <svg className="w-6 h-6 transform -rotate-90" viewBox="0 0 24 24">
                                                <circle
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    fill="none"
                                                    strokeLinecap="round"
                                                    className="text-red-300/50"
                                                />
                                                <circle
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    fill="none"
                                                    strokeLinecap="round"
                                                    strokeDasharray="62.8"
                                                    strokeDashoffset={62.8 * (1 - timeRemaining / 300000)}
                                                    className="text-red-600 transition-all duration-1000"
                                                />
                                            </svg>
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {/* Submit Button */}
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <Button
                                    onClick={() => setShowSubmitModal(true)}
                                    disabled={submitting}
                                    className={`
                                    bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 
                                    text-white shadow-xl hover:shadow-2xl rounded-xl px-6 py-3 font-semibold
                                    transition-all duration-300 relative overflow-hidden group
                                    ${submitting ? 'opacity-90 cursor-not-allowed' : ''}
                                `}
                                    size="lg"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 transform group-hover:scale-110 transition-transform duration-300"></div>
                                    <div className="relative flex items-center gap-2">
                                        {submitting ? (
                                            <>
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                <span>Submitting...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Send className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                                                <span>Submit Exam</span>
                                            </>
                                        )}
                                    </div>
                                </Button>
                            </motion.div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 lg:mt-2">
                        <div className="flex justify-between text-xs text-gray-600 mb-1 px-1">
                            <span>Progress</span>
                            <span>{Math.round(((answers.length) / questions.length) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${((answers.length) / questions.length) * 100}%` }}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-4">
                <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                    {/* Main Content Area */}
                    <div className="xl:col-span-3">
                        {currentQuestion ? (
                            <>
                                {/* Mobile Navigation - Swipe Area */}
                                <div className="relative">
                                    {/* Floating Navigation Buttons for Desktop */}
                                    <AnimatePresence>
                                        {showFloatingNav && (
                                            <>
                                                {/* Previous Button */}
                                                {currentQuestionIndex > 0 && (
                                                    <motion.div
                                                        initial={{ opacity: 0, x: -20 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: -20 }}
                                                        className="fixed top-1/2 transform -translate-y-1/2 z-30 hidden xl:block"
                                                        style={{ left: 'calc(25% - 30px)' }}
                                                    >
                                                        <motion.button
                                                            onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                                                            className="bg-white/95 backdrop-blur-sm border-2 border-blue-300 rounded-full p-3 shadow-xl hover:shadow-2xl transition-all duration-300 group"
                                                        >
                                                            <ChevronLeft className="h-6 w-6 text-blue-600" />
                                                        </motion.button>
                                                    </motion.div>
                                                )}

                                                {/* Next Button */}
                                                {currentQuestionIndex < questions.length - 1 && (
                                                    <motion.div
                                                        initial={{ opacity: 0, x: 20 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: 20 }}
                                                        className="fixed top-1/2 transform -translate-y-1/2 z-30 hidden xl:block"
                                                        style={{ right: 'calc(25% - 64px)' }}
                                                    >
                                                        <motion.button
                                                            onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                                                            className="bg-white/95 backdrop-blur-sm border-2 border-blue-300 rounded-full p-3 shadow-xl hover:shadow-2xl transition-all duration-300 group"
                                                        >
                                                            <ChevronRight className="h-6 w-6 text-blue-600" />
                                                        </motion.button>
                                                    </motion.div>
                                                )}
                                            </>
                                        )}
                                    </AnimatePresence>

                                    {/* Question Card with Enhanced Mobile Design */}
                                    <motion.div
                                        key={currentQuestionIndex}
                                        initial={{ opacity: 0, x: 50 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -50 }}
                                        transition={{ duration: 0.3 }}
                                        onTouchStart={handleTouchStart}
                                        onTouchMove={handleTouchMove}
                                        onTouchEnd={handleTouchEnd}
                                        className="cursor-grab active:cursor-grabbing"
                                    >
                                        <Card className="shadow-sm border border-gray-200 bg-white md:shadow-xl md:border-0 md:bg-white/90 md:backdrop-blur-sm">
                                            <CardHeader className="pb-4">
                                                <div className="flex items-start justify-between">
                                                    <div className="space-y-3 flex-1">
                                                        {/* Compact Question Header */}
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <Badge variant="outline" className="text-xs font-semibold bg-blue-50 text-blue-700 border-blue-200">
                                                                Q{currentQuestionIndex + 1}
                                                            </Badge>
                                                            <Badge variant={
                                                                currentQuestion.difficulty === 'EASY' ? 'success' :
                                                                    currentQuestion.difficulty === 'MEDIUM' ? 'warning' : 'destructive'
                                                            } className="text-xs">
                                                                {currentQuestion.difficulty}
                                                            </Badge>
                                                            <span className="text-xs text-gray-500 font-medium">
                                                                {currentQuestion.points || 1} pts
                                                            </span>
                                                            {isFlagged && (
                                                                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs">
                                                                    <Flag className="h-3 w-3 mr-1 fill-yellow-500" />
                                                                    Flagged
                                                                </Badge>
                                                            )}
                                                        </div>

                                                        {/* Question Text - Mobile Optimized */}
                                                        <div className="space-y-4">

                                                            <CardTitle className="text-xl leading-relaxed text-gray-900 md:text-2xl">
                                                                <EditorContentDisplay
                                                                    content={currentQuestion.text}
                                                                    format="auto-detect"
                                                                    className="prose prose-sm max-w-none"
                                                                    showTooltip={false}
                                                                    allowBasicFormatting={true}
                                                                />
                                                            </CardTitle>

                                                            {/* Question Media */}
                                                            {currentQuestion.media?.url && (
                                                                <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200 question-media-container">
                                                                    <div className="flex items-center gap-2 mb-2">
                                                                        <span className="text-xs font-medium text-gray-700">Media:</span>
                                                                    </div>
                                                                    <div className="flex justify-center">
                                                                        <img
                                                                            src={currentQuestion.media.url}
                                                                            alt={currentQuestion.media.caption || "Question media"}
                                                                            className="max-w-full h-auto max-h-48 rounded-lg object-contain border shadow-sm question-media"
                                                                            onError={(e) => {
                                                                                const container = e.currentTarget.closest('.question-media-container');
                                                                                if (container) {
                                                                                    (container as HTMLElement).style.display = 'none';
                                                                                }
                                                                            }}
                                                                        />
                                                                    </div>
                                                                    {currentQuestion.media.caption && (
                                                                        <p className="text-xs text-gray-600 text-center mt-2">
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
                                                        className={`ml-2 ${isFlagged ? "text-yellow-600" : "text-gray-400"}`}
                                                    >
                                                        <Flag className={`h-5 w-5 ${isFlagged ? 'fill-yellow-500' : ''}`} />
                                                    </Button>
                                                </div>
                                            </CardHeader>
                                            <CardContent className="space-y-4">
                                                {/* Mobile Navigation Buttons - Compact */}
                                                <div className="flex xl:hidden justify-between items-center gap-3 mb-2">
                                                    <motion.button
                                                        onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                                                        disabled={currentQuestionIndex === 0}
                                                        whileTap={{ scale: 0.95 }}
                                                        className={`
                                                        flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-sm
                                                        ${currentQuestionIndex === 0
                                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                                : 'bg-white border border-gray-300 text-gray-700 shadow-sm hover:bg-gray-50'
                                                            }
                                                        transition-all duration-200
                                                    `}
                                                    >
                                                        <ChevronLeft className="h-4 w-4" />
                                                        Previous
                                                    </motion.button>

                                                    <motion.button
                                                        onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                                                        disabled={currentQuestionIndex === questions.length - 1}
                                                        whileTap={{ scale: 0.95 }}
                                                        className={`
                                                        flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-sm
                                                        ${currentQuestionIndex === questions.length - 1
                                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                                : 'bg-white border border-gray-300 text-gray-700 shadow-sm hover:bg-gray-50'
                                                            }
                                                        transition-all duration-200
                                                    `}
                                                    >
                                                        Next
                                                        <ChevronRight className="h-4 w-4" />
                                                    </motion.button>
                                                </div>

                                                {/* Options List - Mobile Optimized */}
                                                {/* Options List - Mobile Optimized with EditorContentDisplay */}
                                                {/* Options List - Mobile Optimized with EditorContentDisplay */}
                                                {currentQuestion.options && currentQuestion.options.length > 0 && (
                                                    <div className="space-y-2">
                                                        {currentQuestion.options.map((option: any) => {
                                                            // ✅ FIXED: Get the current answer and check if this option is selected
                                                            const answer = currentAnswer;

                                                            // Handle different possible response formats
                                                            let isSelected = false;

                                                            if (answer) {
                                                                // Check if response is an object with selectedOption
                                                                if (typeof answer.response === 'object' && answer.response !== null) {
                                                                    isSelected = answer.response.selectedOption === option.key;
                                                                }
                                                                // Check if response is a direct string (fallback)
                                                                else if (typeof answer.response === 'string') {
                                                                    isSelected = answer.response === option.key;
                                                                }
                                                                // Check if response is in the format we're using
                                                                else if (answer.response && answer.response.selectedOption) {
                                                                    isSelected = answer.response.selectedOption === option.key;
                                                                }
                                                            }

                                                            // Also check in the answers array if currentAnswer is not working
                                                            // This is a backup check
                                                            if (!isSelected) {
                                                                const answerInArray = answers.find(a => a.questionId === currentQuestion.id);
                                                                if (answerInArray) {
                                                                    if (typeof answerInArray.response === 'object' && answerInArray.response !== null) {
                                                                        isSelected = answerInArray.response.selectedOption === option.key;
                                                                    } else if (typeof answerInArray.response === 'string') {
                                                                        isSelected = answerInArray.response === option.key;
                                                                    }
                                                                }
                                                            }

                                                            return (
                                                                <motion.button
                                                                    key={option.key}
                                                                    onClick={() => handleAnswerSelect(option.key)}
                                                                    whileHover={{ scale: 1.01 }}
                                                                    whileTap={{ scale: 0.99 }}
                                                                    className={`
                        w-full text-left p-3 rounded-xl border-2 transition-all duration-150
                        hover:border-blue-300 hover:bg-blue-50
                        ${isSelected
                                                                            ? 'border-blue-500 bg-blue-50 shadow-sm'
                                                                            : 'border-gray-200 bg-white'
                                                                        }
                        cursor-pointer
                    `}
                                                                >
                                                                    <div className="flex items-start gap-3">
                                                                        <div className={`
                            flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-lg font-medium text-sm
                            ${isSelected
                                                                                ? 'bg-blue-600 text-white'
                                                                                : 'bg-gray-100 text-gray-700 border border-gray-300'
                                                                            }
                        `}>
                                                                            {option.key}
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <div className="font-medium text-gray-900 break-words text-sm">
                                                                                <EditorContentDisplay
                                                                                    content={option.text}
                                                                                    format="auto-detect"
                                                                                    className="prose prose-sm max-w-none"
                                                                                    showTooltip={false}
                                                                                    allowBasicFormatting={true}
                                                                                />
                                                                            </div>
                                                                            {/* Option Media */}
                                                                            {option.media?.url && (
                                                                                <div className="mt-2 p-2 bg-gray-50 rounded-lg border border-gray-200 option-media-container">
                                                                                    <div className="flex justify-center">
                                                                                        <img
                                                                                            src={option.media.url}
                                                                                            alt={option.media.caption || `Option ${option.key} media`}
                                                                                            className="max-w-full h-auto max-h-24 rounded-lg object-contain border option-media"
                                                                                            onError={(e) => {
                                                                                                const container = e.currentTarget.closest('.option-media-container');
                                                                                                if (container) {
                                                                                                    (container as HTMLElement).style.display = 'none';
                                                                                                }
                                                                                            }}
                                                                                        />
                                                                                    </div>
                                                                                    {option.media.caption && (
                                                                                        <p className="text-xs text-gray-600 text-center mt-1">
                                                                                            {option.media.caption}
                                                                                        </p>
                                                                                    )}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </motion.button>
                                                            );
                                                        })}
                                                    </div>
                                                )}


                                                {/* If you have an explanation field that shows after submission, add this: */}
                                                {/* Explanation Section (typically shown after exam completion) */}
                                                {/* {currentQuestion.explanation && (
    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-2 mb-2">
            <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
                <h4 className="font-semibold text-blue-900 mb-1">Explanation</h4>
                <div className="text-blue-800 text-sm">
                    <EditorContentDisplay
                        content={currentQuestion.explanation}
                        format="auto-detect"
                        className="prose prose-sm max-w-none prose-blue"
                        showTooltip={false}
                        allowBasicFormatting={true}
                    />
                </div>
            </div>
        </div>
    </div>
)} */}
                                            </CardContent>
                                        </Card>
                                    </motion.div>

                                    {/* Desktop Navigation Buttons */}
                                    <div className="hidden xl:flex justify-between items-center mt-6">
                                        <motion.button
                                            onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                                            disabled={currentQuestionIndex === 0}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            className={`
                                            flex items-center gap-2 px-8 py-4 rounded-xl font-semibold transition-all duration-200
                                            ${currentQuestionIndex === 0
                                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                    : 'bg-blue-500 text-white shadow-lg hover:bg-blue-600 hover:shadow-xl'
                                                }
                                        `}
                                        >
                                            <ChevronLeft className="h-5 w-5" />
                                            Previous Question
                                        </motion.button>

                                        <motion.button
                                            onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                                            disabled={currentQuestionIndex === questions.length - 1}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            className={`
                                            flex items-center gap-2 px-8 py-4 rounded-xl font-semibold transition-all duration-200
                                            ${currentQuestionIndex === questions.length - 1
                                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                    : 'bg-blue-500 text-white shadow-lg hover:bg-blue-600 hover:shadow-xl'
                                                }
                                        `}
                                        >
                                            Next Question
                                            <ChevronRight className="h-5 w-5" />
                                        </motion.button>
                                    </div>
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

                    {/* Questions Navigation Sidebar - Mobile Enhanced */}
                    <div className="xl:col-span-1 space-y-6">
                        {/* Floating Mobile Questions Button */}
                        <div className="xl:hidden fixed bottom-6 right-6 z-50">
                            <Button
                                onClick={() => setIsQuestionsOpen(!isQuestionsOpen)}
                                className="h-14 w-14 rounded-full bg-blue-600 shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all duration-300 hover:scale-110"
                                size="icon"
                            >
                                <div className="flex flex-col items-center">
                                    <span className="text-xs font-bold text-white">{currentQuestionIndex + 1}</span>
                                    <span className="text-xs text-white">/{questions.length}</span>
                                </div>
                            </Button>
                        </div>

                        {/* Questions Card */}
                        <div className={`xl:sticky xl:top-24 transition-all duration-300 ${isQuestionsOpen ? 'fixed inset-0 z-40 bg-black/50 backdrop-blur-sm' : ''}`}>
                            <Card className={`
                            shadow-2xl border border-gray-200 bg-white
                            transition-all duration-300
                            ${isQuestionsOpen
                                    ? 'fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-11/12 max-w-md max-h-[80vh] overflow-hidden z-50'
                                    : 'xl:block hidden'
                                }
                        `}>
                                {/* Header */}
                                <div className="p-4 bg-blue-600 text-white">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-lg font-semibold">
                                            <span>Questions</span>
                                            <Badge variant="secondary" className="bg-white/20 text-white border-0">
                                                {answers.length}/{questions.length}
                                            </Badge>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setIsQuestionsOpen(false)}
                                            className="xl:hidden text-white hover:bg-white/20 rounded-full h-8 w-8 p-0"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>

                                <CardContent className="p-4 overflow-y-auto">
                                    {/* Questions Grid */}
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
                                                        setIsQuestionsOpen(false);
                                                    }}
                                                    className={`
                                                    relative aspect-square rounded-lg font-medium transition-all duration-200
                                                    flex items-center justify-center text-sm
                                                    group hover:scale-105 active:scale-95
                                                    ${isCurrent
                                                            ? 'bg-blue-600 text-white shadow-lg scale-105 ring-2 ring-blue-300'
                                                            : answer
                                                                ? 'bg-green-500 text-white shadow-md hover:bg-green-600'
                                                                : 'bg-white text-gray-700 border border-gray-300 shadow-sm hover:bg-gray-50'
                                                        }
                                                    ${isFlagged ? 'ring-2 ring-yellow-400' : ''}
                                                `}
                                                >
                                                    {index + 1}
                                                    {isFlagged && (
                                                        <Flag className="h-3 w-3 absolute -top-1 -right-1 text-yellow-500 fill-yellow-500" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Mobile Quick Stats */}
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

                            {/* Backdrop */}
                            {isQuestionsOpen && (
                                <div
                                    className="xl:hidden fixed inset-0 z-30"
                                    onClick={() => setIsQuestionsOpen(false)}
                                />
                            )}
                        </div>

                        {/* Quick Stats - Desktop */}
                        <Card className="hidden xl:block shadow-sm border border-gray-200">
                            <CardHeader className="pb-3">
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

            {/* Submit Modal */}
            {showSubmitModal && (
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
            )}

            {/* Auto Submit Modal */}
            {showAutoSubmitModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ type: "spring", duration: 0.5 }}
                        className="w-full max-w-md mx-auto"
                    >
                        <Card className="w-full shadow-2xl border-0 bg-gradient-to-br from-red-50 to-orange-50 backdrop-blur-sm overflow-hidden">
                            {/* Animated Header */}
                            <div className="bg-gradient-to-r from-red-500 to-orange-500 p-6 relative overflow-hidden">
                                <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
                                <div className="relative z-10 text-center">
                                    <motion.div
                                        animate={{
                                            rotate: [0, -10, 10, -5, 5, 0],
                                            scale: [1, 1.1, 1.2, 1.1, 1]
                                        }}
                                        transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                                        className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm"
                                    >
                                        <Clock className="w-10 h-10 text-white" />
                                    </motion.div>
                                    <h2 className="text-2xl font-bold text-white mb-2">Time's Up!</h2>
                                    <p className="text-white/90 text-sm">Your exam time has expired</p>
                                </div>
                            </div>

                            <CardContent className="p-6">
                                {/* Countdown Animation */}
                                <div className="text-center mb-6">
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 0.3, type: "spring" }}
                                        className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4"
                                    >
                                        <motion.div
                                            animate={{
                                                scale: [1, 1.2, 1],
                                                opacity: [1, 0.7, 1]
                                            }}
                                            transition={{ duration: 1, repeat: Infinity }}
                                            className="text-red-600 font-bold text-lg"
                                        >
                                            0:00
                                        </motion.div>
                                    </motion.div>

                                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                                        Auto-Submitting Your Exam
                                    </h3>
                                    <p className="text-gray-600 mb-4">
                                        Your answers are being submitted automatically. Please wait...
                                    </p>
                                </div>

                                {/* Progress Bar */}
                                <div className="mb-6">
                                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                                        <span>Submitting...</span>
                                        <span>100%</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                        <motion.div
                                            initial={{ width: "0%" }}
                                            animate={{ width: "100%" }}
                                            transition={{ duration: 3, ease: "easeInOut" }}
                                            className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full"
                                        />
                                    </div>
                                </div>

                                {/* Stats Summary */}
                                <div className="bg-white/50 rounded-xl p-4 mb-6 border border-orange-200">
                                    <div className="grid grid-cols-2 gap-4 text-center">
                                        <div>
                                            <div className="text-2xl font-bold text-green-600">{answers.length}</div>
                                            <div className="text-xs text-green-600 font-medium">Questions Answered</div>
                                        </div>
                                        <div>
                                            <div className="text-2xl font-bold text-blue-600">{flaggedQuestions.size}</div>
                                            <div className="text-xs text-blue-600 font-medium">Flagged Questions</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Loading Animation */}
                                <div className="text-center">
                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                        className="inline-flex items-center justify-center w-12 h-12 bg-orange-100 rounded-full mb-3"
                                    >
                                        <Loader2 className="w-6 h-6 text-orange-600" />
                                    </motion.div>
                                    <p className="text-sm text-gray-500">
                                        Redirecting to results page...
                                    </p>
                                </div>

                                {/* Warning Message */}
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 1 }}
                                    className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4"
                                >
                                    <div className="flex items-center gap-2">
                                        <svg className="w-4 h-4 text-yellow-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                        </svg>
                                        <p className="text-xs text-yellow-700">
                                            Do not close this window while submission is in progress.
                                        </p>
                                    </div>
                                </motion.div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            )}
        </div>
    );
}