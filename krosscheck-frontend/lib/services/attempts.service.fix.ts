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
    // Always use public route - IGNORE orgId parameter
    async listAttempts(examId: string, orgId?: string, asAdmin: boolean = false): Promise<ExamAttempt[]> {
        console.log('🔧 USING PUBLIC ROUTE for listAttempts - ignoring orgId:', orgId);
        const res = await apiClient.get(`/exams/${examId}/attempts`, {
            params: { admin: asAdmin }
        });
        return res.data;
    },

    async startAttempt(examId: string, orgId?: string, dto?: any): Promise<ExamAttempt> {
        console.log('🔧 USING PUBLIC ROUTE for startAttempt - ignoring orgId:', orgId);
        const res = await apiClient.post(`/exams/${examId}/attempts`, dto);
        return res.data;
    },

    // ✅ FIXED: Always require examId and use correct route
    async getAttempt(attemptId: string, orgId?: string, examId?: string): Promise<ExamAttempt> {
        console.log('🔧 USING PUBLIC ROUTE for getAttempt - ignoring orgId:', orgId);
        
        let resolvedExamId = examId;

        // If examId not provided, try to resolve it
        if (!resolvedExamId) {
            console.log('🔍 Attempting to resolve examId for getAttempt...');
            
            // Method 1: Try to get from current URL (browser context)
            if (typeof window !== 'undefined') {
                const pathSegments = window.location.pathname.split('/');
                const examIndex = pathSegments.indexOf('exams') + 1;
                if (examIndex > 0 && examIndex < pathSegments.length) {
                    resolvedExamId = pathSegments[examIndex];
                    console.log('📍 Extracted examId from URL:', resolvedExamId);
                }
            }

            // Method 2: If still no examId, throw error
            if (!resolvedExamId) {
                throw new Error('Exam ID is required to fetch attempt details. Please provide examId parameter or ensure you are on a valid exam page.');
            }
        }

        // Final validation
        if (!resolvedExamId || resolvedExamId === ':examId') {
            throw new Error('Invalid exam ID. Please refresh the page and try again.');
        }

        console.log('🎯 Fetching attempt with:', { examId: resolvedExamId, attemptId });
        
        // ✅ FIXED: Always use the correct route with examId
        const res = await apiClient.get(`/exams/${resolvedExamId}/attempts/${attemptId}`);
        return res.data;
    },

    // ✅ FIXED: Proper completeAttempt with multiple resolution methods
    async completeAttempt(attemptId: string, orgId?: string, examId?: string) {
        console.log('🔧 Completing attempt:', { attemptId, orgId, examId });

        let resolvedExamId = examId;

        // Method 1: Use provided examId
        if (!resolvedExamId) {
            console.log('🔍 Attempting to resolve examId...');
            
            // Method 2: Try to get from current URL (browser context)
            if (typeof window !== 'undefined') {
                const pathSegments = window.location.pathname.split('/');
                const examIndex = pathSegments.indexOf('exams') + 1;
                if (examIndex > 0 && examIndex < pathSegments.length) {
                    resolvedExamId = pathSegments[examIndex];
                    console.log('📍 Extracted examId from URL:', resolvedExamId);
                }
            }

            // Method 3: If still no examId, throw error
            if (!resolvedExamId) {
                throw new Error('Exam ID is required for completion. Please provide examId parameter or ensure you are on a valid exam page.');
            }
        }

        // Final validation
        if (!resolvedExamId || resolvedExamId === ':examId') {
            throw new Error('Invalid exam ID. Please refresh the page and try again.');
        }

        console.log('🎯 Final completion with:', { examId: resolvedExamId, attemptId });

        try {
            // Use the results service which handles both org and public routes
            const result = await resultsService.completeAttempt(resolvedExamId, attemptId, orgId);
            console.log('✅ Attempt completed successfully');
            return result;
        } catch (error: any) {
            console.error('❌ Error completing attempt:', error);
            
            // Provide more user-friendly error messages
            if (error.code === 'ERR_NETWORK') {
                throw new Error('Network error: Please check if the server is running.');
            } else if (error.response?.status === 404) {
                throw new Error('Exam or attempt not found.');
            } else {
                throw new Error(`Failed to submit: ${error.message}`);
            }
        }
    },

    // ✅ NEW: Submit answers to an attempt
    async submitAnswers(attemptId: string, answers: any[], orgId?: string, examId?: string) {
        console.log('🔧 Submitting answers:', { attemptId, examId, answersCount: answers.length });
        
        let resolvedExamId = examId;

        // Resolve examId if not provided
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

        try {
            const res = await apiClient.post(`/exams/${resolvedExamId}/attempts/${attemptId}/answers`, {
                answers
            });
            console.log('✅ Answers submitted successfully');
            return res.data;
        } catch (error: any) {
            console.error('❌ Error submitting answers:', error);
            throw error;
        }
    },

    // ✅ NEW: Update a single answer
    async updateAnswer(attemptId: string, questionId: string, answer: any, orgId?: string, examId?: string) {
        console.log('🔧 Updating answer:', { attemptId, examId, questionId });
        
        let resolvedExamId = examId;

        // Resolve examId if not provided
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

        try {
            const res = await apiClient.patch(`/exams/${resolvedExamId}/attempts/${attemptId}/answers`, {
                questionId,
                response: answer
            });
            console.log('✅ Answer updated successfully');
            return res.data;
        } catch (error: any) {
            console.error('❌ Error updating answer:', error);
            throw error;
        }
    },

    // ✅ NEW: Get attempt results
    async getResults(attemptId: string, orgId?: string, examId?: string) {
        console.log('🔧 Getting attempt results:', { attemptId, examId });
        
        let resolvedExamId = examId;

        // Resolve examId if not provided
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

        try {
            const res = await apiClient.get(`/exams/${resolvedExamId}/attempts/${attemptId}/results`);
            console.log('✅ Results fetched successfully');
            return res.data;
        } catch (error: any) {
            console.error('❌ Error fetching results:', error);
            throw error;
        }
    }
};