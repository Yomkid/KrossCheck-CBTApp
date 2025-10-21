// lib/services/exams.service.fix.ts
import apiClient from '@/lib/api/client';

export interface Exam {
    questionCount: number;
    id: string;
    orgId: string;
    title: string;
    description: string;
    duration: number;
    passingScore: number;
    maxAttempts: number;
    status: string;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
    isPublic?: boolean;
}

export const examsServiceFix = {
    // Always use public route - IGNORE orgId parameter
    async getOne(examId: string, orgId?: string): Promise<Exam> {
        console.log('🔧 USING PUBLIC ROUTE for getOne - ignoring orgId:', orgId);
        const res = await apiClient.get(`/exams/${examId}`);
        return res.data;
    }
};