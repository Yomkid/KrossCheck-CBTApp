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


export interface ExamResult {
    id: string;
    examId: string;
    attemptId?: string;
    score: number;
    percentage: number;
    passed: boolean;
    createdAt: string;
    attempt?: {
        id?: string;
        completedAt?: string | null;
        startedAt?: string | null;
        user?: {
            id?: string;
            firstName?: string;
            lastName?: string;
            email?: string;
        };
        exam?: {
            id?: string;
            title?: string;
            passingScore?: number;
        };
        answers?: Array<{
            id: string;
            isCorrect: boolean;
            questionId?: string;
        }>;
    };
}

export interface ResultsSummary {
    total: number;
    passed: number;
    failed: number;
    averageScore: number;
}

export interface OrgResultsSummary {
    totalExams: number;
    totalAttempts: number;
    averageScore: number;
    passRate: number;
    examBreakdown: {
        examId: string;
        examTitle: string;
        averageScore: number;
        passRate: number;
        totalAttempts: number;
    }[];
    topPerformers: {
        userId: string;
        fullName: string;
        averageScore: number;
        totalAttempts: number;
    }[];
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
    async getMyResults(): Promise<ExamResult[]> {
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

    /**
     * GET /orgs/:orgId/exams/:examId/results
     * Organization-scoped results for one exam.
     */
    async getExamResults(orgId: string, examId: string): Promise<ExamResult[]> {
        const { data } = await apiClient.get(
            `/orgs/${orgId}/exams/${examId}/results`
        );
        return data;
    },

    /**
     * Exam-specific summary derived from the actual exam results.
     * The backend's /orgs/:orgId/results/summary is organization-wide,
     * so it must not be used as an exam-specific summary.
     */
    async getResultsSummary(orgId: string, examId: string): Promise<ResultsSummary> {
        const results = await this.getExamResults(orgId, examId);
        const total = results.length;
        const passed = results.filter((result) => result.passed).length;
        const averageScore = total
            ? results.reduce((sum, result) => sum + (result.percentage ?? 0), 0) / total
            : 0;

        return {
            total,
            passed,
            failed: total - passed,
            averageScore,
        };
    },

    /**
     * GET /orgs/:orgId/exams/:examId/results/:resultId
     */
    async getResult(
        orgId: string,
        examId: string,
        resultId: string
    ): Promise<ExamResult> {
        const { data } = await apiClient.get(
            `/orgs/${orgId}/exams/${examId}/results/${resultId}`
        );
        return data;
    },

    /**
     * GET /orgs/:orgId/results/summary
     * This is organization-wide analytics, not an individual exam summary.
     */
    async getOrgResultsSummary(orgId: string): Promise<OrgResultsSummary> {
        const { data } = await apiClient.get(`/orgs/${orgId}/results/summary`);
        return data;
    },

    /**
     * CSV export generated from the results returned by the real list endpoint.
     */
    async exportResults(
        orgId: string,
        examId: string,
        format: 'csv'
    ): Promise<Blob> {
        const results = await this.getExamResults(orgId, examId);
        const escapeCsv = (value: unknown) =>
            `"${String(value ?? '').replace(/"/g, '""')}"`;

        const rows = [
            ['Student Name', 'Email', 'Score', 'Percentage', 'Status', 'Completed At'],
            ...results.map((result) => [
                `${result.attempt?.user?.firstName ?? ''} ${result.attempt?.user?.lastName ?? ''}`.trim(),
                result.attempt?.user?.email ?? '',
                result.score,
                result.percentage,
                result.passed ? 'PASSED' : 'FAILED',
                result.attempt?.completedAt ?? result.createdAt ?? '',
            ]),
        ];

        const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\r\n');
        return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    },

    /**
     * GET /orgs/:orgId/exams/:examId/results/:resultId/pdf
     * Downloads one result PDF (not a bulk PDF export).
     */
    async downloadExamResultPdf(
        orgId: string,
        examId: string,
        resultId: string
    ): Promise<Blob> {
        const response = await apiClient.get(
            `/orgs/${orgId}/exams/${examId}/results/${resultId}/pdf`,
            { responseType: 'blob' }
        );
        return new Blob([response.data], { type: 'application/pdf' });
    },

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