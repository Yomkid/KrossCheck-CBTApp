import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { attemptsApi, ExamWithDetails, StartAttemptResponse } from '@/lib/services/attempts';
import { useRequireAuth } from './useRequireAuth';

export interface Question {
    id: string;
    text: string;
    options: string[];
    selectedAnswer: number | null;
    flagged: boolean;
}

interface UseExamAttemptReturn {
    examData: ExamWithDetails | null;
    attempt: StartAttemptResponse | null;
    currentQuestion: number;
    answers: Record<string, number | null>;
    flaggedQuestions: Record<string, boolean>;
    timeLeft: number;
    isLoading: boolean;
    error: string | null;
    handleAnswerSelect: (questionId: string, optionIndex: number) => void;
    handleFlagQuestion: (questionId: string) => void;
    handleSubmitExam: () => void;
    setCurrentQuestion: (index: number) => void;
}

export function useExamAttempt(): UseExamAttemptReturn {
    const { user } = useRequireAuth();
    const params = useParams();
    const router = useRouter();

    const orgId = params.orgId as string;
    const examId = params.examId as string;
    const attemptId = params.attemptId as string;

    const [examData, setExamData] = useState<ExamWithDetails | null>(null);
    const [attempt, setAttempt] = useState<StartAttemptResponse | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<Record<string, number | null>>({});
    const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        initializeAttempt();
    }, [orgId, examId, attemptId, user]);

    useEffect(() => {
        if (timeLeft <= 0 && attempt) {
            handleSubmitExam();
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft, attempt]);

    const initializeAttempt = async () => {
        if (!user || !orgId || !examId) return;

        try {
            setIsLoading(true);

            if (attemptId) {
                // Resume existing attempt
                const [examDetails, attemptDetails] = await Promise.all([
                    attemptsApi.getExamDetails(orgId, examId),
                    attemptsApi.getAttempt(orgId, examId, attemptId)
                ]);

                setExamData(examDetails);
                setAttempt(attemptDetails);
                setTimeLeft(calculateTimeLeft(attemptDetails.startedAt, examDetails.duration));

                // Restore answers from attempt
                const savedAnswers: Record<string, number | null> = {};
                attemptDetails.answers?.forEach((answer: any) => {
                    savedAnswers[answer.questionId] = answer.selectedOption;
                });
                setAnswers(savedAnswers);
            } else {
                // Start new attempt
                const examDetails = await attemptsApi.getExamDetails(orgId, examId);
                const newAttempt = await attemptsApi.startAttempt(orgId, examId);

                setExamData(examDetails);
                setAttempt(newAttempt);
                setTimeLeft(examDetails.duration * 60);

                // Update URL to include attempt ID
                router.replace(`/orgs/${orgId}/exams/${examId}/attempts/${newAttempt.id}`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to initialize exam');
        } finally {
            setIsLoading(false);
        }
    };

    const calculateTimeLeft = (startedAt: string, duration: number): number => {
        const startTime = new Date(startedAt).getTime();
        const currentTime = new Date().getTime();
        const elapsedSeconds = Math.floor((currentTime - startTime) / 1000);
        const totalSeconds = duration * 60;
        return Math.max(0, totalSeconds - elapsedSeconds);
    };

    const handleAnswerSelect = async (questionId: string, optionIndex: number) => {
        if (!attempt) return;

        const newAnswers = { ...answers, [questionId]: optionIndex };
        setAnswers(newAnswers);

        try {
            await attemptsApi.submitAnswer(orgId, examId, attempt.id, {
                questionId,
                selectedOption: optionIndex,
            });
        } catch (err) {
            console.error('Failed to save answer:', err);
            // Optionally show error to user
        }
    };

    const handleFlagQuestion = (questionId: string) => {
        setFlaggedQuestions(prev => ({
            ...prev,
            [questionId]: !prev[questionId],
        }));
    };

    const handleSubmitExam = async () => {
        if (!attempt) return;

        try {
            await attemptsApi.submitExam(orgId, examId, attempt.id);
            router.push(`/orgs/${orgId}/exams/${examId}/results/${attempt.id}`);
        } catch (err) {
            setError('Failed to submit exam');
        }
    };

    return {
        examData,
        attempt,
        currentQuestion,
        answers,
        flaggedQuestions,
        timeLeft,
        isLoading,
        error,
        handleAnswerSelect,
        handleFlagQuestion,
        handleSubmitExam,
        setCurrentQuestion,
    };
}