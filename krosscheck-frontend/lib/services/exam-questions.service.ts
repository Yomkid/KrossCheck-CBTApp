// lib/services/exam-questions.service.ts
import apiClient from '@/lib/api/client';

export interface ExamQuestion {
    id: string;
    examId: string;
    questionId: string;
    order: number;
    points: number;
    createdAt: string;
    updatedAt: string;
    question?: {
        id: string;
        text: string;
        type: string;
        options?: Record<string, string>;
        correctAnswer?: string | string[];
        explanation?: string;
        difficulty?: string;
        tags: string[];
    };
}

export interface AttachQuestionDto {
    questionId: string;
    order?: number;
    points?: number;
}

export interface UpdateExamQuestionDto {
    order?: number;
    points?: number;
}


// For future bulk endpoint
export interface BulkAttachQuestionsDto {
  questions: AttachQuestionDto[];
}

export interface BulkAttachResult {
  success: ExamQuestion[];
  failures: {
    dto: AttachQuestionDto;
    error: any;
  }[];
}

export const examQuestionsService = {
    // 📌 List all questions for an exam
    list(orgId: string, examId: string) {
        return apiClient
            .get(`/orgs/${orgId}/exams/${examId}/questions`)
            .then((res) => res.data);
    },

    // 📌 Attach a question to an exam
    attach(orgId: string, examId: string, dto: AttachQuestionDto) {
        return apiClient
            .post(`/orgs/${orgId}/exams/${examId}/questions`, dto)
            .then((res) => res.data);
    },

    // 📌 Update an exam question
    update(orgId: string, examId: string, examQuestionId: string, dto: UpdateExamQuestionDto) {
        return apiClient
            .patch(`/orgs/${orgId}/exams/${examId}/questions/${examQuestionId}`, dto)
            .then((res) => res.data);
    },

    // 📌 Remove a question from an exam
    remove(orgId: string, examId: string, examQuestionId: string) {
        return apiClient
            .delete(`/orgs/${orgId}/exams/${examId}/questions/${examQuestionId}`)
            .then((res) => res.data);
    },


    // Bulk attachment using the new endpoint
  async attachBulk(orgId: string, examId: string, dtos: AttachQuestionDto[]): Promise<ExamQuestion[]> {
    const { data } = await apiClient.post(`/orgs/${orgId}/exams/${examId}/questions/bulk`, {
      questions: dtos
    });
    return data;
  },


};