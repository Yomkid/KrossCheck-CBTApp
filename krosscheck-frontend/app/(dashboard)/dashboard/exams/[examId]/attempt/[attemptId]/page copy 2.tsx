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
    Save,
    Flag,
    CheckCircle,
    Loader2,
    Send,
    AlertCircle,
    ChevronDown,
    Info,
    Lightbulb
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


    // Add this state to your component
    const [showExplanation, setShowExplanation] = useState<Set<string>>(new Set());

    // Toggle explanation visibility
    const toggleExplanation = (questionId: string) => {
        setShowExplanation(prev => {
            const newSet = new Set(prev);
            if (newSet.has(questionId)) {
                newSet.delete(questionId);
            } else {
                newSet.add(questionId);
            }
            return newSet;
        });
    };

    // const loadExamData = async () => {
    //     try {
    //         setLoading(true);
    //         const [attemptData, examData, answersData] = await Promise.all([
    //             attemptsService.getAttempt(activeOrg?.id, examId, attemptId),
    //             examsService.getOne(activeOrg?.id, examId),
    //             answersService.listAttemptAnswers(activeOrg?.id, examId, attemptId)
    //         ]);

    //         setAttempt(attemptData);
    //         setExam(examData);
    //         setQuestions(examData.questions.map((eq: any) => ({
    //             ...eq.question,
    //             order: eq.order,
    //             points: eq.points
    //         })));
    //         setAnswers(answersData);

    //         if (attemptData.status === 'COMPLETED') {
    //             toast({
    //                 title: "Exam already completed",
    //                 description: "This exam attempt has already been submitted.",
    //                 variant: "default"
    //             });
    //             router.push(`/dashboard/exams/${examId}/attempts/${attemptId}`);
    //         }

    //     } catch (error: any) {
    //         console.error('Error loading exam data:', error);
    //         toast({
    //             title: "Error loading exam",
    //             description: error.response?.data?.message || 'Failed to load exam data',
    //             variant: "destructive"
    //         });
    //         router.push(`/dashboard/exams/${examId}`);
    //     } finally {
    //         setLoading(false);
    //     }
    // };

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

            // 🔥 CRITICAL FIX: Load questions with their options
            // Extract question IDs from exam data
            const questionIds = examData.questions.map((eq: any) =>
                eq.question?.id || eq.questionId
            ).filter(Boolean);

            console.log('Question IDs to load:', questionIds);

            // Load each question with its options
            const questionsWithOptions = await Promise.all(
                questionIds.map(async (questionId: string) => {
                    try {
                        // You'll need to create this service method
                        const questionDetail = await questionsService.getOne(activeOrg?.id, questionId);
                        console.log('Loaded question:', questionDetail);
                        return questionDetail;
                    } catch (error) {
                        console.error(`Error loading question ${questionId}:`, error);
                        return null;
                    }
                })
            );

            // Filter out any failed loads and set questions
            const validQuestions = questionsWithOptions.filter(q => q !== null);
            console.log('Final questions with options:', validQuestions);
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

    // const loadExamData = async () => {
    //     try {
    //         setLoading(true);
    //         const [attemptData, examData, answersData] = await Promise.all([
    //             attemptsService.getAttempt(activeOrg.id, examId, attemptId),
    //             examsService.getOne(activeOrg.id, examId),
    //             answersService.listAttemptAnswers(activeOrg.id, examId, attemptId)
    //         ]);

    //         setAttempt(attemptData);
    //         setExam(examData);
    //         setAnswers(answersData);

    //         // Enhanced question extraction with proper ID handling
    //         const examQuestions = examData.questions.map((eq: any) => {
    //             const question = eq.question || {};

    //             // Debug each question
    //             console.log('📋 Exam Question Entry:', eq);
    //             console.log('Question ID from eq:', eq.questionId);
    //             console.log('Question ID from question:', question.id);

    //             return {
    //                 ...question,
    //                 id: question.id || eq.questionId, // Ensure we have an ID
    //                 order: eq.order,
    //                 points: eq.points,
    //                 options: question.options || []
    //             };
    //         });

    //         console.log('✅ Final Questions:', examQuestions);
    //         setQuestions(examQuestions);

    //         // Check for any questions without IDs
    //         const questionsWithoutIds = examQuestions.filter(q => !q.id);
    //         if (questionsWithoutIds.length > 0) {
    //             console.error('❌ Questions without IDs:', questionsWithoutIds);
    //         }

    //         if (attemptData.status === 'COMPLETED') {
    //             toast({
    //                 title: "Exam already completed",
    //                 description: "This exam attempt has already been submitted.",
    //                 variant: "default"
    //             });
    //             router.push(`/dashboard/exams/${examId}/attempts/${attemptId}`);
    //         }

    //     } catch (error: any) {
    //         console.error('Error loading exam data:', error);
    //         toast({
    //             title: "Error loading exam",
    //             description: error.response?.data?.message || 'Failed to load exam data',
    //             variant: "destructive"
    //         });
    //         router.push(`/dashboard/exams/${examId}`);
    //     } finally {
    //         setLoading(false);
    //     }
    // };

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

    const handleSubmitExam = async () => {
        if (!confirm('Are you sure you want to submit your exam? This action cannot be undone.')) {
            return;
        }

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
        }
    };

    // const handleAnswerSelect = async (selectedAnswer: string) => {
    //     if (!currentQuestion) return;

    //     try {
    //         setSaving(true);
    //         const answerData = {
    //             questionId: currentQuestion.id,
    //             answer: selectedAnswer,
    //             isFlagged: flaggedQuestions.has(currentQuestion.id)
    //         };

    //         await answersService.submitAnswer(
    //             activeOrg?.id,
    //             examId,
    //             attemptId,
    //             currentQuestion.id,
    //             answerData
    //         );

    //         // Refresh answers
    //         const updatedAnswers = await answersService.listAttemptAnswers(activeOrg?.id, examId, attemptId);
    //         setAnswers(updatedAnswers);

    //         toast({
    //             title: "Answer saved",
    //             description: "Your answer has been saved successfully.",
    //             className: "bg-green-50 text-green-800 border-green-200"
    //         });

    //     } catch (error: any) {
    //         console.error('Error saving answer:', error);
    //         toast({
    //             title: "Error saving answer",
    //             description: error.response?.data?.message || 'Failed to save answer',
    //             variant: "destructive"
    //         });
    //     } finally {
    //         setSaving(false);
    //     }
    // };



    // const handleAnswerSelect = async (selectedAnswer: string) => {
    //     if (!currentQuestion || !currentQuestion.id) {
    //         console.error('No current question or question ID');
    //         return;
    //     }

    //     try {
    //         setSaving(true);

    //         // Debug: Log what we're sending
    //         console.log('Submitting answer for question:', currentQuestion.id);
    //         console.log('Selected answer:', selectedAnswer);

    //         // Create the DTO object properly
    //         const dto = {
    //             questionId: currentQuestion.id,  // This must be a valid UUID
    //             response: selectedAnswer
    //         };

    //         await answersService.submitAnswer(
    //             activeOrg.id,
    //             examId,
    //             attemptId,
    //             dto  // Pass the DTO object
    //         );

    //         // Refresh answers
    //         const updatedAnswers = await answersService.listAttemptAnswers(activeOrg.id, examId, attemptId);
    //         setAnswers(updatedAnswers);

    //         toast({
    //             title: "Answer saved",
    //             description: "Your answer has been saved successfully.",
    //             className: "bg-green-50 text-green-800 border-green-200"
    //         });

    //     } catch (error: any) {
    //         console.error('Error saving answer:', error);
    //         toast({
    //             title: "Error saving answer",
    //             description: error.response?.data?.message || 'Failed to save answer',
    //             variant: "destructive"
    //         });
    //     } finally {
    //         setSaving(false);
    //     }
    // };

    // const handleAnswerSelect = async (selectedAnswer: string) => {
    //     if (!currentQuestion || !currentQuestion.id) {
    //         console.error('No current question or question ID');
    //         return;
    //     }

    //     try {
    //         setSaving(true);

    //         // Enhanced debugging
    //         console.log('🎯 ANSWER SUBMISSION DEBUG:');
    //         console.log('Question ID:', currentQuestion.id);
    //         console.log('Selected Answer:', selectedAnswer);
    //         console.log('Question Type:', currentQuestion.type);
    //         console.log('Correct Answer from DB:', currentQuestion.correctAnswer);
    //         console.log('Correct Answer Type:', typeof currentQuestion.correctAnswer);
    //         console.log('Is Correct Answer Array?', Array.isArray(currentQuestion.correctAnswer));

    //         // Check if this should be correct
    //         const shouldBeCorrect = Array.isArray(currentQuestion.correctAnswer)
    //             ? currentQuestion.correctAnswer.includes(selectedAnswer)
    //             : currentQuestion.correctAnswer === selectedAnswer;

    //         console.log('Should this be correct?', shouldBeCorrect);

    //         const dto = {
    //             questionId: currentQuestion.id,
    //             response: selectedAnswer
    //         };

    //         const result = await answersService.submitAnswer(
    //             activeOrg.id,
    //             examId,
    //             attemptId,
    //             dto
    //         );

    //         console.log('✅ Answer submission result:', result);

    //         // Refresh answers
    //         const updatedAnswers = await answersService.listAttemptAnswers(activeOrg.id, examId, attemptId);
    //         setAnswers(updatedAnswers);

    //         // Check if the answer was marked correct
    //         const submittedAnswer = updatedAnswers.find(a => a.questionId === currentQuestion.id);
    //         console.log('📊 Submitted answer result:', submittedAnswer);

    //         toast({
    //             title: "Answer saved",
    //             description: "Your answer has been saved successfully.",
    //             className: "bg-green-50 text-green-800 border-green-200"
    //         });

    //     } catch (error: any) {
    //         console.error('❌ Error saving answer:', error);
    //         console.error('Error response:', error.response?.data);

    //         toast({
    //             title: "Error saving answer",
    //             description: error.response?.data?.message || 'Failed to save answer',
    //             variant: "destructive"
    //         });
    //     } finally {
    //         setSaving(false);
    //     }
    // };

    const handleAnswerSelect = async (selectedAnswer: string) => {
        try {
            setSaving(true);

            console.log('🎯 SUBMITTING ANSWER:');
            console.log('Question ID:', currentQuestion.id);
            console.log('Selected Answer:', selectedAnswer);

            const dto = {
                questionId: currentQuestion.id,
                response: selectedAnswer
            };

            const result = await answersService.submitAnswer(
                activeOrg.id,
                examId,
                attemptId,
                dto
            );

            console.log('✅ BACKEND RESPONSE:');
            console.log('Answer ID:', result.id);
            console.log('Is Correct:', result.isCorrect); // Should now be true/false
            console.log('Full Response:', result);

            // Refresh answers
            const updatedAnswers = await answersService.listAttemptAnswers(activeOrg.id, examId, attemptId);
            setAnswers(updatedAnswers);

            toast({
                title: result.isCorrect ? "Correct! 🎉" : "Answer saved",
                description: result.isCorrect
                    ? "Your answer is correct!"
                    : "Your answer has been saved.",
                variant: result.isCorrect ? "default" : "default",
                className: result.isCorrect
                    ? "bg-green-50 text-green-800 border-green-200"
                    : "bg-blue-50 text-blue-800 border-blue-200"
            });

        } catch (error: any) {
            console.error('❌ Error saving answer:', error);
            toast({
                title: "Error saving answer",
                description: error.response?.data?.message || 'Failed to save answer',
                variant: "destructive"
            });
        } finally {
            setSaving(false);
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
    // Add this right after your currentQuestion declaration
    // useEffect(() => {
    //     if (currentQuestion) {
    //         console.log('🔍 CURRENT QUESTION DEBUG:');
    //         console.log('Question ID:', currentQuestion.id);
    //         console.log('Question Type:', typeof currentQuestion.id);
    //         console.log('Question Data:', currentQuestion);
    //         console.log('Has Options:', !!currentQuestion.options);
    //         console.log('Options:', currentQuestion.options);
    //     }
    // }, [currentQuestion]);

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
                                <p className="text-gray-600 text-sm">Exam Attempt • {user?.name}</p>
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
                                onClick={handleSubmitExam}
                                disabled={submitting}
                                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg"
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

            <div className="container mx-auto px-6 py-8">
                {/* Progress Bar */}
                <div className="mb-8">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                        <span className="font-medium">
                            Progress: {currentQuestionIndex + 1} of {questions.length}
                            ({Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}%)
                        </span>
                        <span className="font-medium">
                            {answers.length} of {questions.length} answered
                        </span>
                    </div>
                    <Progress value={((currentQuestionIndex + 1) / questions.length) * 100} className="h-3" />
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
                                                    {isFlagged && (
                                                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                                                            <Flag className="h-3 w-3 mr-1 fill-yellow-500" />
                                                            Flagged
                                                        </Badge>
                                                    )}
                                                </div>
                                                <CardTitle className="text-2xl leading-relaxed text-gray-900">
                                                    {currentQuestion.text}
                                                </CardTitle>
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
                                        {/* Options Grid */}
                                        {currentQuestion.options && currentQuestion.options.length > 0 && (
                                            <div className="space-y-4">
                                                <h3 className="font-semibold text-gray-700 text-lg">Select your answer:</h3>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {currentQuestion.options.map((option: any) => {
                                                        const isSelected = currentAnswer?.answer === option.key;
                                                        return (
                                                            <button
                                                                key={option.key}
                                                                onClick={() => handleAnswerSelect(option.key)}
                                                                disabled={saving}
                                                                className={`
                                                                    relative p-6 rounded-xl border-2 transition-all duration-300 transform hover:scale-105
                                                                    ${isSelected
                                                                        ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-lg scale-105 ring-2 ring-blue-200'
                                                                        : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 shadow-md'
                                                                    }
                                                                    ${saving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                                                                `}
                                                            >
                                                                <div className="flex items-start gap-4">
                                                                    <div className={`
                                                                        flex items-center justify-center w-10 h-10 rounded-full font-bold text-lg
                                                                        ${isSelected
                                                                            ? 'bg-blue-600 text-white shadow-lg'
                                                                            : 'bg-gray-100 text-gray-700 shadow-sm'
                                                                        }
                                                                    `}>
                                                                        {option.key}
                                                                    </div>
                                                                    <div className="flex-1 text-left">
                                                                        <div className="font-medium text-gray-900 text-lg mb-2">
                                                                            {option.text}
                                                                        </div>
                                                                        {option.media?.url && (
                                                                            <div className="mt-2">
                                                                                <img
                                                                                    src={option.media.url}
                                                                                    alt={`Option ${option.key} media`}
                                                                                    className="max-w-full h-auto rounded-lg max-h-24 object-contain border"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                {isSelected && (
                                                                    <div className="absolute top-2 right-2">
                                                                        <div className="bg-blue-600 text-white p-1 rounded-full">
                                                                            <CheckCircle className="h-4 w-4" />
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        {/* Answer Status */}
                                        {/* {currentAnswer && (
                                            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                                <div className="flex items-center gap-2 text-green-800">
                                                    <CheckCircle className="h-5 w-5" />
                                                    <span className="font-medium">Answer saved</span>
                                                    <Badge variant="outline" className="ml-2 bg-green-100 text-green-700">
                                                        Selected: {currentAnswer.answer}
                                                    </Badge>
                                                </div>
                                            </div>
                                        )} */}

                                        {/* {currentAnswer && (
                                            <div className={`border-2 rounded-lg p-4 transition-all duration-300 ${currentAnswer.isCorrect
                                                ? 'bg-green-50 border-green-300 shadow-green-100 shadow-md'
                                                : 'bg-red-50 border-red-300 shadow-red-100 shadow-md'
                                                }`}>
                                                <div className="flex items-center gap-3">
                                                    {currentAnswer.isCorrect ? (
                                                        <div className="flex items-center gap-2 text-green-700">
                                                            <CheckCircle className="h-6 w-6" />
                                                            <div>
                                                                <span className="font-semibold text-lg">Correct! 🎉</span>
                                                                <div className="text-sm mt-1">
                                                                    Your answer <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">
                                                                        {currentAnswer.response}
                                                                    </Badge> is correct.
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2 text-red-700">
                                                            <AlertCircle className="h-6 w-6" />
                                                            <div>
                                                                <span className="font-semibold text-lg">Incorrect</span>
                                                                <div className="text-sm mt-1 space-y-1">
                                                                    <div>
                                                                        Your answer: <Badge variant="outline" className="bg-red-100 text-red-800 border-red-300">
                                                                            {currentAnswer.response}
                                                                        </Badge>
                                                                    </div>
                                                                    {currentQuestion.correctAnswer && (
                                                                        <div>
                                                                            Correct answer: <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-300">
                                                                                {Array.isArray(currentQuestion.correctAnswer)
                                                                                    ? currentQuestion.correctAnswer.join(', ')
                                                                                    : currentQuestion.correctAnswer
                                                                                }
                                                                            </Badge>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )} */}

                                        {currentAnswer && (
                                            <div className="space-y-4">
                                                {/* Answer Status Card */}
                                                <div className={`p-4 rounded-xl border-2 transition-all duration-500 ${currentAnswer.isCorrect
                                                        ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 shadow-lg shadow-green-100/50'
                                                        : 'bg-gradient-to-r from-red-50 to-orange-50 border-red-200 shadow-lg shadow-red-100/50'
                                                    }`}>
                                                    <div className="flex items-center gap-4">
                                                        <div className={`p-3 rounded-full ${currentAnswer.isCorrect
                                                                ? 'bg-green-500 text-white'
                                                                : 'bg-red-500 text-white'
                                                            }`}>
                                                            {currentAnswer.isCorrect ? (
                                                                <CheckCircle className="h-6 w-6" />
                                                            ) : (
                                                                <AlertCircle className="h-6 w-6" />
                                                            )}
                                                        </div>
                                                        <div className="flex-1">
                                                            <h3 className={`font-bold text-lg ${currentAnswer.isCorrect ? 'text-green-800' : 'text-red-800'
                                                                }`}>
                                                                {currentAnswer.isCorrect ? 'Excellent! Correct Answer 🎉' : 'Incorrect Answer'}
                                                            </h3>
                                                            <div className="flex flex-wrap gap-2 mt-2">
                                                                <Badge variant="secondary" className={
                                                                    currentAnswer.isCorrect
                                                                        ? 'bg-green-100 text-green-800 border-green-300'
                                                                        : 'bg-red-100 text-red-800 border-red-300'
                                                                }>
                                                                    Your answer: {currentAnswer.response}
                                                                </Badge>
                                                                {!currentAnswer.isCorrect && currentQuestion.correctAnswer && (
                                                                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-300">
                                                                        Correct: {Array.isArray(currentQuestion.correctAnswer) ? currentQuestion.correctAnswer.join(', ') : currentQuestion.correctAnswer}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Explanation Card */}
                                                {currentQuestion.explanation && (
                                                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl overflow-hidden shadow-lg shadow-blue-100/30">
                                                        <button
                                                            onClick={() => toggleExplanation(currentQuestion.id)}
                                                            className="w-full flex items-center justify-between p-4 hover:bg-blue-100/50 transition-all duration-300 group"
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div className={`p-2 rounded-full transition-all duration-300 ${showExplanation.has(currentQuestion.id)
                                                                        ? 'bg-blue-500 text-white'
                                                                        : 'bg-white text-blue-600 border border-blue-200 group-hover:bg-blue-500 group-hover:text-white'
                                                                    }`}>
                                                                    <Lightbulb className="h-5 w-5" />
                                                                </div>
                                                                <div className="text-left">
                                                                    <span className="font-semibold text-blue-900 block">
                                                                        {showExplanation.has(currentQuestion.id) ? 'Hide Explanation' : 'View Explanation'}
                                                                    </span>
                                                                    <span className="text-sm text-blue-700">
                                                                        {showExplanation.has(currentQuestion.id)
                                                                            ? 'Click to collapse the explanation'
                                                                            : 'Understand the reasoning behind this answer'
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <ChevronDown className={`h-5 w-5 text-blue-600 transition-transform duration-300 ${showExplanation.has(currentQuestion.id) ? 'rotate-180' : ''
                                                                }`} />
                                                        </button>

                                                        {/* Animated Explanation Content */}
                                                        <div className={`transition-all duration-500 overflow-hidden ${showExplanation.has(currentQuestion.id) ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                                                            }`}>
                                                            <div className="p-4 border-t border-blue-200/50">
                                                                <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-blue-100">
                                                                    <div className="flex items-start gap-3">
                                                                        <div className="flex-shrink-0 mt-1">
                                                                            <Info className="h-5 w-5 text-blue-500" />
                                                                        </div>
                                                                        <div>
                                                                            <h4 className="font-bold text-blue-900 mb-2 text-lg">Explanation</h4>
                                                                            <p className="text-blue-800 leading-relaxed text-base">
                                                                                {currentQuestion.explanation}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                {/* Navigation Buttons */}
                                <div className="flex justify-between items-center">
                                    <Button
                                        variant="outline"
                                        onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                                        disabled={currentQuestionIndex === 0}
                                        className="gap-2 px-6 py-3"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Previous Question
                                    </Button>

                                    <div className="flex items-center gap-2 text-sm text-gray-500">
                                        {saving && (
                                            <div className="flex items-center gap-2 text-blue-600">
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                Saving...
                                            </div>
                                        )}
                                    </div>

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
                        <Card className="shadow-lg border-blue-200">
                            <CardHeader className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-t-lg">
                                <CardTitle className="flex items-center gap-2">
                                    <CheckCircle className="h-5 w-5" />
                                    Questions
                                </CardTitle>
                                <CardDescription className="text-blue-100">
                                    Navigate through questions
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-4">
                                <div className="grid grid-cols-4 gap-3">
                                    {questions.map((question, index) => {
                                        const answer = getCurrentAnswer(question.id);
                                        const isFlagged = flaggedQuestions.has(question.id);
                                        const isCurrent = index === currentQuestionIndex;

                                        return (
                                            <button
                                                key={question.id}
                                                onClick={() => navigateToQuestion(index)}
                                                className={`
                                                    relative h-12 rounded-lg font-medium transition-all duration-200 transform hover:scale-105
                                                    ${isCurrent
                                                        ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg scale-105'
                                                        : answer
                                                            ? 'bg-green-100 text-green-800 border-2 border-green-300 shadow-md'
                                                            : 'bg-white text-gray-700 border-2 border-gray-300 shadow-sm hover:border-blue-400'
                                                    }
                                                    ${isFlagged ? 'ring-2 ring-yellow-400 ring-offset-1' : ''}
                                                `}
                                            >
                                                {index + 1}
                                                {answer && (
                                                    <CheckCircle className="h-3 w-3 absolute -top-1 -right-1 text-green-600" />
                                                )}
                                                {isFlagged && (
                                                    <Flag className="h-3 w-3 absolute -bottom-1 -right-1 text-yellow-500 fill-yellow-500" />
                                                )}
                                            </button>
                                        );
                                    })}



                                </div>
                            </CardContent>
                        </Card>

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
        </div>
    );
}