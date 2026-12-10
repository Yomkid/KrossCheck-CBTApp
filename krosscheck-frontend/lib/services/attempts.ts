import type { Exam } from './exams.service';
import type { ExamAttempt } from './attempts.service';
import type { ExamQuestion } from './exam-questions.service';

export interface StartAttemptResponse {
    id: string;
    examId: string;
    userId: string;
    status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
    startedAt: string;
    submittedAt?: string;
}

export interface ExamWithDetails extends Exam {
    title: string;
    subject: string;
    questions: ExamQuestion[];
    duration: number;
    totalQuestions: number;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export interface SubmitAnswerDto {
    questionId: string;
    selectedOption: number;
}

class AttemptsApi {
    private baseUrl = '/api';

    async startAttempt(orgId: string, examId: string): Promise<StartAttemptResponse> {
        const response = await fetch(`${this.baseUrl}/orgs/${orgId}/exams/${examId}/attempts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
            throw new Error('Failed to start attempt');
        }

        return response.json();
    }

    async getAttempt(orgId: string, examId: string, attemptId: string): Promise<ExamAttempt> {
        const response = await fetch(`${this.baseUrl}/orgs/${orgId}/exams/${examId}/attempts/${attemptId}`);

        if (!response.ok) {
            throw new Error('Failed to fetch attempt');
        }

        return response.json();
    }

    async submitAnswer(orgId: string, examId: string, attemptId: string, answer: SubmitAnswerDto): Promise<void> {
        const response = await fetch(`${this.baseUrl}/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/answers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(answer),
        });

        if (!response.ok) {
            throw new Error('Failed to submit answer');
        }
    }

    async submitExam(orgId: string, examId: string, attemptId: string): Promise<void> {
        const response = await fetch(`${this.baseUrl}/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/submit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
            throw new Error('Failed to submit exam');
        }
    }

    async getExamDetails(orgId: string, examId: string): Promise<ExamWithDetails> {
        const response = await fetch(`${this.baseUrl}/orgs/${orgId}/exams/${examId}`);

        if (!response.ok) {
            throw new Error('Failed to fetch exam details');
        }

        return response.json();
    }
}

export const attemptsApi = new AttemptsApi();