// lib/services/attempts.service.ts
import apiClient from '@/lib/api/client';

export interface ExamAttempt {
    id: string;
    examId: string;
    userId: string;
    status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
    startedAt: string;
    completedAt?: string;
    answers?: Answer[];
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
    user?: {  // ✅ Add user details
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

export interface StartAttemptDto {
    allowPartial?: boolean;
}

export const attemptsService = {
    // Start a new attempt
    startAttempt(orgId: string, examId: string, dto?: StartAttemptDto): Promise<ExamAttempt> {
        return apiClient
            .post(`/orgs/${orgId}/exams/${examId}/attempts`, dto)
            .then((res) => res.data);
    },

    // Get a specific attempt
    getAttempt(orgId: string, examId: string, attemptId: string): Promise<ExamAttempt> {
        return apiClient
            .get(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}`)
            .then((res) => res.data);
    },

    // List attempts for an exam
    listAttempts(orgId: string, examId: string, asAdmin: boolean = false): Promise<ExamAttempt[]> {
        return apiClient
            .get(`/orgs/${orgId}/exams/${examId}/attempts`, {
                params: { admin: asAdmin }
            })
            .then((res) => res.data);
    },

    // Submit an answer
    submitAnswer(orgId: string, examId: string, attemptId: string, questionId: string, response: any): Promise<Answer> {
        return apiClient
            .post(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/answers`, {
                questionId,
                response
            })
            .then((res) => res.data);
    },

    // Complete an attempt
    completeAttempt(orgId: string, examId: string, attemptId: string): Promise<any> {
        return apiClient
            .post(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/complete`)
            .then((res) => res.data);
    }
};