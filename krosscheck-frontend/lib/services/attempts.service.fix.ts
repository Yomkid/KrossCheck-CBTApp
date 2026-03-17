// lib/services/attempts.service.fix.ts
import apiClient from '@/lib/api/client';
import { resultsService } from './results.service';

export interface ExamAttempt {
    duration: number;
    id: string;
    examId: string;
    userId: string;
    status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
    startedAt: string;
    completedAt?: string;
    answers?: any[];
    exam?: {
        id: string;
        title: string;
        duration?: number;
        passingScore?: number;
        questionLimit?: number | null;
    };
    result?: {
        id: string;
        score: number;
        percentage: number;
        passed: boolean;
    };
    user?: {
        id: string;
        name: string;
        email: string;
    };
    metadata?: {
        assignedQuestionIds?: string[];
        totalAssigned?: number;
        totalInBank?: number;
        questionLimit?: number | null;
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// The new startAttempt backend response shape:
//   { attempt, exam, questions, meta }
//
// Previous code returned `res.data` directly and the page treated it as an
// ExamAttempt — meaning attempt.id was actually undefined because `res.data`
// was the outer envelope, not the attempt object.
// ─────────────────────────────────────────────────────────────────────────────
export interface StartAttemptResponse {
    attempt: ExamAttempt;
    exam: {
        id: string;
        title: string;
        description?: string;
        duration?: number;
        passingScore?: number;
        maxAttempts?: number;
        questionLimit?: number | null;
    };
    questions: {
        id: string;
        order: number;
        points: number;
        question: {
            id: string;
            text: string;
            type: string;
            options: any;
            media?: any;
            difficulty?: string;
            tags?: string[];
        };
    }[];
    meta: {
        totalAssigned: number;
        totalInBank: number;
        wasRandomised: boolean;
    };
}

export interface Answer {
    id: string;
    attemptId: string;
    questionId: string;
    response: any;
    createdAt: string;
    updatedAt: string;
}

export const attemptsServiceFix = {

    async listAttempts(examId: string, orgId?: string, asAdmin: boolean = false): Promise<ExamAttempt[]> {
        console.log('🔧 USING PUBLIC ROUTE for listAttempts - ignoring orgId:', orgId);
        const res = await apiClient.get(`/exams/${examId}/attempts`, {
            params: { admin: asAdmin }
        });
        return res.data;
    },

    // ─── startAttempt ──────────────────────────────────────────────────────
    // Returns the FULL envelope { attempt, exam, questions, meta } so the
    // exam page can access both the attempt id AND the assigned questions
    // without making a second API call.
    // ─────────────────────────────────────────────────────────────────────────
    async startAttempt(examId: string, orgId?: string, dto?: any): Promise<StartAttemptResponse> {
        console.log('🔧 USING PUBLIC ROUTE for startAttempt - ignoring orgId:', orgId);
        const res = await apiClient.post(`/exams/${examId}/attempts`, dto);

        // Backend returns { attempt, exam, questions, meta }
        // Guard: if the backend is old and returns a flat attempt object,
        // wrap it so the caller always gets the new shape.
        if (res.data && res.data.attempt) {
            return res.data as StartAttemptResponse;
        }

        // Legacy / flat response fallback
        return {
            attempt: res.data,
            exam:      res.data.exam      ?? {},
            questions: res.data.questions ?? [],
            meta: {
                totalAssigned: 0,
                totalInBank:   0,
                wasRandomised: false,
            },
        };
    },

    // ─── getAttempt ────────────────────────────────────────────────────────
    // Used on page refresh mid-exam.  Returns just the ExamAttempt row.
    // ─────────────────────────────────────────────────────────────────────────
    // async getAttempt(attemptId: string, orgId?: string, examId?: string): Promise<ExamAttempt> {
    //     console.log('🔧 USING PUBLIC ROUTE for getAttempt - ignoring orgId:', orgId);

    //     let resolvedExamId = examId;

    //     if (!resolvedExamId) {
    //         console.log('🔍 Attempting to resolve examId for getAttempt...');

    //         if (typeof window !== 'undefined') {
    //             const pathSegments = window.location.pathname.split('/');
    //             const examIndex = pathSegments.indexOf('exams') + 1;
    //             if (examIndex > 0 && examIndex < pathSegments.length) {
    //                 resolvedExamId = pathSegments[examIndex];
    //                 console.log('📍 Extracted examId from URL:', resolvedExamId);
    //             }
    //         }

    //         if (!resolvedExamId) {
    //             throw new Error('Exam ID is required to fetch attempt details.');
    //         }
    //     }

    //     if (!resolvedExamId || resolvedExamId === ':examId') {
    //         throw new Error('Invalid exam ID. Please refresh the page and try again.');
    //     }

    //     console.log('🎯 Fetching attempt with:', { examId: resolvedExamId, attemptId });
    //     const res = await apiClient.get(`/exams/${resolvedExamId}/attempts/${attemptId}`);
    //     return res.data;
    // },

async getAttempt(attemptId: string, orgId?: string, examId?: string): Promise<ExamAttempt> {
    console.log('🔧 USING PUBLIC ROUTE for getAttempt - ignoring orgId:', orgId);
    console.log('🔧 RAW PARAMS - attemptId:', attemptId, 'examId:', examId);

    // CRITICAL: Add validation at the start
    if (!attemptId) {
        console.error('❌ CRITICAL: attemptId is undefined or empty!');
        console.trace('Stack trace to see who called this');
        throw new Error('Attempt ID is required and cannot be undefined');
    }

    let resolvedExamId = examId;

    if (!resolvedExamId) {
        console.log('🔍 Attempting to resolve examId for getAttempt...');

        if (typeof window !== 'undefined') {
            const pathSegments = window.location.pathname.split('/');
            console.log('📍 Current path:', window.location.pathname);
            console.log('📍 Path segments:', pathSegments);
            
            const examIndex = pathSegments.indexOf('exams') + 1;
            console.log('📍 examIndex:', examIndex);
            
            if (examIndex > 0 && examIndex < pathSegments.length) {
                resolvedExamId = pathSegments[examIndex];
                console.log('📍 Extracted examId from URL:', resolvedExamId);
            }
            
            // Also check if attemptId is in the URL
            const attemptIndex = pathSegments.indexOf('attempt') + 1;
            if (attemptIndex > 0 && attemptIndex < pathSegments.length) {
                const urlAttemptId = pathSegments[attemptIndex];
                console.log('📍 URL attemptId:', urlAttemptId);
                console.log('📍 Passed attemptId:', attemptId);
                console.log('📍 Do they match?', urlAttemptId === attemptId);
            }
        }

        if (!resolvedExamId) {
            throw new Error('Exam ID is required to fetch attempt details.');
        }
    }

    if (!resolvedExamId || resolvedExamId === ':examId') {
        throw new Error('Invalid exam ID. Please refresh the page and try again.');
    }

    console.log('🎯 Final values - resolvedExamId:', resolvedExamId, 'attemptId:', attemptId);
    console.log('🎯 Making API call to:', `/exams/${resolvedExamId}/attempts/${attemptId}`);
    
    const res = await apiClient.get(`/exams/${resolvedExamId}/attempts/${attemptId}`);
    return res.data;
},

    // ─── getAttemptQuestions ───────────────────────────────────────────────
    // Reload assigned questions for an in-progress attempt (page refresh).
    // Calls the new GET /exams/:examId/attempts/:attemptId/questions endpoint.
    // ─────────────────────────────────────────────────────────────────────────
    async getAttemptQuestions(attemptId: string, examId: string) {
        console.log('🔧 Reloading assigned questions for attempt:', attemptId);
        const res = await apiClient.get(`/exams/${examId}/attempts/${attemptId}/questions`);
        return res.data; // { attemptId, examId, questions[], meta }
    },

    // ─── completeAttempt ──────────────────────────────────────────────────
    async completeAttempt(attemptId: string, orgId?: string, examId?: string) {
        console.log('🔧 Completing attempt:', { attemptId, orgId, examId });

        let resolvedExamId = examId;

        if (!resolvedExamId) {
            console.log('🔍 Attempting to resolve examId...');

            if (typeof window !== 'undefined') {
                const pathSegments = window.location.pathname.split('/');
                const examIndex = pathSegments.indexOf('exams') + 1;
                if (examIndex > 0 && examIndex < pathSegments.length) {
                    resolvedExamId = pathSegments[examIndex];
                    console.log('📍 Extracted examId from URL:', resolvedExamId);
                }
            }

            if (!resolvedExamId) {
                throw new Error('Exam ID is required for completion.');
            }
        }

        if (!resolvedExamId || resolvedExamId === ':examId') {
            throw new Error('Invalid exam ID. Please refresh the page and try again.');
        }

        console.log('🎯 Final completion with:', { examId: resolvedExamId, attemptId });

        try {
            const result = await resultsService.completeAttempt(resolvedExamId, attemptId, orgId);
            console.log('✅ Attempt completed successfully');
            return result;
        } catch (error: any) {
            console.error('❌ Error completing attempt:', error);
            if (error.code === 'ERR_NETWORK') {
                throw new Error('Network error: Please check if the server is running.');
            } else if (error.response?.status === 404) {
                throw new Error('Exam or attempt not found.');
            } else {
                throw new Error(`Failed to submit: ${error.message}`);
            }
        }
    },

    async submitAnswers(attemptId: string, answers: any[], orgId?: string, examId?: string) {
        console.log('🔧 Submitting answers:', { attemptId, examId, answersCount: answers.length });

        let resolvedExamId = examId;

        if (!resolvedExamId && typeof window !== 'undefined') {
            const pathSegments = window.location.pathname.split('/');
            const examIndex = pathSegments.indexOf('exams') + 1;
            if (examIndex > 0 && examIndex < pathSegments.length) {
                resolvedExamId = pathSegments[examIndex];
            }
        }

        if (!resolvedExamId) {
            throw new Error('Exam ID is required to submit answers');
        }

        const res = await apiClient.post(`/exams/${resolvedExamId}/attempts/${attemptId}/answers`, {
            answers
        });
        return res.data;
    },

    async updateAnswer(attemptId: string, questionId: string, answer: any, orgId?: string, examId?: string) {
        console.log('🔧 Updating answer:', { attemptId, examId, questionId });

        let resolvedExamId = examId;

        if (!resolvedExamId && typeof window !== 'undefined') {
            const pathSegments = window.location.pathname.split('/');
            const examIndex = pathSegments.indexOf('exams') + 1;
            if (examIndex > 0 && examIndex < pathSegments.length) {
                resolvedExamId = pathSegments[examIndex];
            }
        }

        if (!resolvedExamId) {
            throw new Error('Exam ID is required to update answer');
        }

        const res = await apiClient.patch(
            `/exams/${resolvedExamId}/attempts/${attemptId}/answers`,
            { questionId, response: answer }
        );
        return res.data;
    },

    async getResults(attemptId: string, orgId?: string, examId?: string) {
        console.log('🔧 Getting attempt results:', { attemptId, examId });

        let resolvedExamId = examId;

        if (!resolvedExamId && typeof window !== 'undefined') {
            const pathSegments = window.location.pathname.split('/');
            const examIndex = pathSegments.indexOf('exams') + 1;
            if (examIndex > 0 && examIndex < pathSegments.length) {
                resolvedExamId = pathSegments[examIndex];
            }
        }

        if (!resolvedExamId) {
            throw new Error('Exam ID is required to get results');
        }

        const res = await apiClient.get(`/exams/${resolvedExamId}/attempts/${attemptId}/results`);
        return res.data;
    }
};