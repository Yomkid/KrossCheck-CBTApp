// lib/services/answers.service.ts
import apiClient from '@/lib/api/client';

export interface Answer {
    id: string;
    attemptId: string;
    questionId: string;
    response: any;
    note?: string;
    isCorrect?: boolean; // ✅ Add this field
    createdAt: string;
    updatedAt: string;
}

export interface SubmitAnswerDto {
    questionId: string;
    response: any;
    note?: string;
}

export const answersService = {
    // Submit or update an answer
    //     submitAnswer(
    // orgId: string, examId: string, attemptId: string, dto: SubmitAnswerDto, answerData: { questionId: any; answer: string; isFlagged: boolean; }    ): Promise<Answer> {
    //         return apiClient
    //             .post(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/answers`, dto)
    //             .then((res) => res.data);
    //     },

    submitAnswer(
        orgId: string,
        examId: string,
        attemptId: string,
        dto: SubmitAnswerDto  // Just pass the DTO object
    ): Promise<Answer> {
        return apiClient
            .post(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/answers`, dto)
            .then((res) => res.data);
    },

    // List answers for an attempt
    listAttemptAnswers(
        orgId: string,
        examId: string,
        attemptId: string
    ): Promise<Answer[]> {
        return apiClient
            .get(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/answers`)
            .then((res) => res.data);
    },

    // Get a specific answer
    getAnswer(
        orgId: string,
        examId: string,
        attemptId: string,
        answerId: string
    ): Promise<Answer> {
        return apiClient
            .get(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/answers/${answerId}`)
            .then((res) => res.data);
    }
};