// lib/services/results.service.ts
// Calls the real backend endpoints that now exist.

import apiClient from '@/lib/api/client';

export interface UserResult {
    id: string;
    examId: string;
    examTitle: string;
    score: number;
    percentage: number;
    passed: boolean;
    completedAt: string;
}

export interface UserResultsSummary {
    totalExams: number;
    passedExams: number;
    failedExams: number;
    averageScore: number;
    passRate: number;
    exams: { examId: string; examTitle: string; score: number; passed: boolean; date: string }[];
}

export const resultsService = {
    /**
     * GET /me/results/recent
     * Returns the most recent 5 results — used by the dashboard RecentResultsList widget.
     */
    async getMyRecentResults(limit = 5): Promise<UserResult[]> {
        const { data } = await apiClient.get('/me/results/recent', { params: { limit } });
        return data;
    },

    /**
     * GET /me/results/summary
     * Returns totalExams, passedExams, passRate, averageScore for the MetricsPanel.
     */
    async getMyResultsSummary(): Promise<UserResultsSummary> {
        const { data } = await apiClient.get('/me/results/summary');
        return data;
    },

    /**
     * GET /me/results
     * All results for the logged-in user.
     */
    async getMyResults(): Promise<UserResult[]> {
        const { data } = await apiClient.get('/me/results');
        return data;
    },

    /**
     * GET /me/results/:resultId
     * Single result detail.
     */
    async getMyResult(resultId: string) {
        const { data } = await apiClient.get(`/me/results/${resultId}`);
        return data;
    },

    /**
     * POST /exams/:examId/attempts/:attemptId/complete
     * Complete an exam attempt and get the results
     */
    async completeAttempt(examId: string, attemptId: string, orgId?: string): Promise<any> {
        try {
            // If orgId is provided, use the org route, otherwise use public route
            const url = orgId
                ? `/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/complete`
                : `/exams/${examId}/attempts/${attemptId}/complete`;

            const { data } = await apiClient.post(url);
            return data;
        } catch (error) {
            console.error('Error completing attempt:', error);
            throw error;
        }
    },

    /**
     * GET /me/results/:resultId/pdf
     * Download result as PDF. Returns a Blob URL suitable for <a download>.
     */
    async downloadResultPdf(resultId: string): Promise<string> {
        const response = await apiClient.get(`/me/results/${resultId}/pdf`, {
            responseType: 'blob',
        });
        const blob = new Blob([response.data], { type: 'application/pdf' });
        return URL.createObjectURL(blob);
    },
};