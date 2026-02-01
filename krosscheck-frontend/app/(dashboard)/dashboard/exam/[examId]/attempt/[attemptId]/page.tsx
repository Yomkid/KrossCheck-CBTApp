// app/dashboard/orgs/[orgId]/exams/[examId]/attempt/[attemptId]/page.tsx
// app/dashboard/exams/[examId]/attempt/[attemptId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { attemptsService } from '@/lib/services/attempts.service';
import { examsService } from '@/lib/services/exams.service';
import { questionsService } from '@/lib/services/questions.service';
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
    Send
} from 'lucide-react';
import { AnswerSubmissionForm } from '@/components/AnswerSubmissionForm';

export default function ExamAttemptPage() {
    const params = useParams();
    const router = useRouter();
    // const orgId = params.orgId as string;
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
    const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
    // ✅ Check if activeOrg is available FIRST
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
                examsService.getOne(activeOrg?.id, examId), // ✅ This includes exam questions
                answersService.listAttemptAnswers(activeOrg?.id, examId, attemptId)
            ]);

            setAttempt(attemptData);
            setExam(examData);

            // Extract questions from the exam data (they're already included)
            const examQuestions = examData.questions.map((eq: any) => ({
                ...eq.question,
                order: eq.order // Include the order if needed
            }));

            setQuestions(examQuestions);
            setAnswers(answersData);

            // Check if attempt is already completed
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

    const handleAnswerSubmitted = () => {
        // Refresh answers after submission
        answersService.listAttemptAnswers(activeOrg?.id, examId, attemptId)
            .then(setAnswers)
            .catch(console.error);
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
                </div>
            </div>
        );
    }

    if (!attempt || !exam) {
        return (
            <div className="container mx-auto p-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900">Exam not found</h1>
                    <p className="text-gray-600">The exam you're trying to access doesn't exist.</p>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = currentQuestion ? getCurrentAnswer(currentQuestion.id) : null;

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" onClick={() => router.push(`/dashboard/exams/${examId}`)}>
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Exit Exam
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{exam.title}</h1>
                        <p className="text-gray-600">Exam Attempt</p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    {timeRemaining !== null && (
                        <div className="flex items-center gap-2 bg-red-100 text-red-800 px-3 py-2 rounded-lg">
                            <Clock className="h-5 w-5" />
                            <span className="font-mono font-bold">{formatTimeRemaining(timeRemaining)}</span>
                            <span className="text-sm">remaining</span>
                        </div>
                    )}

                    <Button
                        onClick={handleSubmitExam}
                        disabled={submitting}
                        className="bg-green-600 hover:bg-green-700"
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

            {/* Progress Bar */}
            <div className="space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                    <span>Progress: {currentQuestionIndex + 1} of {questions.length}</span>
                    <span>{Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% Complete</span>
                </div>
                <Progress value={((currentQuestionIndex + 1) / questions.length) * 100} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Questions Navigation */}
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Questions</CardTitle>
                        <CardDescription>
                            {answers.length} of {questions.length} answered
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-5 gap-2">
                            {Array.isArray(questions) && questions.map((question, index) => {
                                const answer = getCurrentAnswer(question.id);
                                return (
                                    <Button
                                        key={question.id}
                                        variant={index === currentQuestionIndex ? "default" : "outline"}
                                        size="sm"
                                        className={`h-10 w-10 p-0 ${answer ? 'bg-green-100 text-green-800 border-green-200' : ''}`}
                                        onClick={() => navigateToQuestion(index)}
                                    >
                                        {index + 1}
                                        {answer && <CheckCircle className="h-3 w-3 ml-1" />}
                                    </Button>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Question Content */}
                <div className="lg:col-span-3 space-y-6">
                    {currentQuestion ? (
                        <>
                            <Card>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <CardTitle>Question {currentQuestionIndex + 1}</CardTitle>
                                        <Badge variant="outline">
                                            {currentQuestion.type?.replace('_', ' ') || 'Question'}
                                        </Badge>
                                    </div>
                                    {currentQuestion.difficulty && (
                                        <CardDescription>
                                            Difficulty: <Badge variant={
                                                currentQuestion.difficulty === 'EASY' ? 'success' :
                                                    currentQuestion.difficulty === 'MEDIUM' ? 'warning' : 'destructive'
                                            }>
                                                {currentQuestion.difficulty}
                                            </Badge>
                                        </CardDescription>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    <p className="text-lg mb-4">{currentQuestion.text}</p>

                                    {currentQuestion.options && currentQuestion.options.length > 0 && (
                                        <div className="space-y-2 mb-4">
                                            <h4 className="font-medium">Options:</h4>
                                            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                                                {currentQuestion.options.map((option: any) => (
                                                    <div key={option.key} className="flex items-start gap-3 py-2">
                                                        <span className="font-medium min-w-[20px]">{option.key}:</span>
                                                        <div className="flex-1">
                                                            <span className="text-gray-900">{option.text}</span>
                                                            {option.media && (
                                                                <div className="mt-2">
                                                                    <img
                                                                        src={option.media.url}
                                                                        alt={`Option ${option.key} media`}
                                                                        className="max-w-full h-auto rounded-md max-h-32 object-contain"
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Answer Form */}
                            <AnswerSubmissionForm
                                orgId={activeOrg?.id!}
                                examId={examId}
                                attemptId={attemptId}
                                question={currentQuestion}
                                currentAnswer={currentAnswer}
                                onAnswerSubmitted={handleAnswerSubmitted}
                            />
                        </>
                    ) : (
                        <Card>
                            <CardContent className="text-center py-12">
                                <p className="text-gray-500">No questions available for this exam.</p>
                            </CardContent>
                        </Card>
                    )}

                    {/* Navigation Buttons */}
                    <div className="flex justify-between">
                        <Button
                            variant="outline"
                            onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                            disabled={currentQuestionIndex === 0}
                        >
                            <ChevronLeft className="h-4 w-4 mr-2" />
                            Previous
                        </Button>

                        <Button
                            onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
                            disabled={currentQuestionIndex === questions.length - 1}
                        >
                            Next
                            <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Exam Instructions */}
            <Card className="bg-blue-50 border-blue-200">
                <CardHeader>
                    <CardTitle className="text-blue-800">Exam Instructions</CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="list-disc list-inside space-y-1 text-blue-700">
                        <li>Answer all questions to the best of your ability</li>
                        <li>Your progress is automatically saved as you work</li>
                        <li>You can navigate between questions using the numbered buttons</li>
                        <li>Click "Submit Exam" when you're finished</li>
                        {exam.duration && (
                            <li>Time limit: {exam.duration} minutes</li>
                        )}
                    </ul>
                </CardContent>
            </Card>
        </div>
    );
}