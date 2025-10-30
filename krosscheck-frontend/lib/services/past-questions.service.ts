// lib/services/past-questions.service.ts
import { PastQuestion, Answer, PastQuestionContent } from '@/types/past-question';

// Mock data
const mockPastQuestions: PastQuestion[] = [
  {
    id: 'pq1',
    title: 'Mathematics 101 - 2023',
    description: 'Final examination questions for Mathematics 101',
    year: 2023,
    subject: 'Mathematics',
    institution: 'University of Technology',
    courseCode: 'MATH101',
    thumbnail: '/api/placeholder/200/260',
    questionFile: '/assets/pdf/math.pdf',
    questionFileSize: '2.4 MB',
    uploadedBy: 'teacher1',
    questionPages: 12,
    answers: [
      {
        id: 'ans1',
        pastQuestionId: 'pq1',
        type: 'pdf',
        content: '/assets/pdf/math.pdf',
        fileSize: '1.8 MB',
        pages: 8,
        isVerified: true,
        uploadedBy: 'admin',
        createdAt: '2024-01-15T10:00:00Z'
      }
    ],
    linkedExams: ['exam1'],
    linkedContents: ['content1'],
    tags: ['calculus', 'algebra', 'final-exam'],
    isPublished: true,
    createdAt: '2024-01-10T08:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z'
  },
  {
    id: 'pq2',
    title: 'Physics 201 - 2022',
    description: `The document outlines a scheme of work for the first term covering topics on computer systems. It includes: 1) An introduction and overview of computer systems including definitions of computers, constituents of hardware and software, and characteristics of computers. 2) Discussions of data and information, including definitions, differences between the two, and examples. 3) Descriptions of early computing devices from pre-computer age to the 19th century, including the abacus, slide rule, and Napier's bones.`,
    year: 2022,
    subject: 'Physics',
    institution: 'Science University',
    courseCode: 'PHY201',
    thumbnail: '/api/placeholder/200/260',
    questionFile: '/assets/pdf/math.pdf',
    uploadedBy: 'teacher2',
    questionFileSize: '3.1 MB',
    questionPages: 15,
    answers: [
      {
        id: 'ans2',
        pastQuestionId: 'pq2',
        type: 'text',
        content: 'Detailed solutions for all questions...',
        isVerified: true,
        uploadedBy: 'professor',
        createdAt: '2024-01-12T14:30:00Z'
      }
    ],
    linkedExams: [],
    linkedContents: [],
    tags: ['mechanics', 'waves', 'midterm'],
    isPublished: true,
    createdAt: '2024-01-08T09:00:00Z',
    updatedAt: '2024-01-12T14:30:00Z'
  }
];

class PastQuestionsService {
  private baseUrl = '/api/past-questions';

  async listPastQuestions(params?: {
    subject?: string;
    year?: number;
    institution?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ pastQuestions: PastQuestion[]; total: number }> {
    await new Promise(resolve => setTimeout(resolve, 500));

    let filteredQuestions = [...mockPastQuestions];

    // Apply filters
    if (params?.subject) {
      filteredQuestions = filteredQuestions.filter(pq => pq.subject === params.subject);
    }

    if (params?.year) {
      filteredQuestions = filteredQuestions.filter(pq => pq.year === params.year);
    }

    if (params?.institution) {
      filteredQuestions = filteredQuestions.filter(pq => pq.institution === params.institution);
    }

    if (params?.search) {
      const searchLower = params.search.toLowerCase();
      filteredQuestions = filteredQuestions.filter(
        pq =>
          pq.title.toLowerCase().includes(searchLower) ||
          pq.description.toLowerCase().includes(searchLower) ||
          pq.courseCode.toLowerCase().includes(searchLower) ||
          pq.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    return {
      pastQuestions: filteredQuestions,
      total: filteredQuestions.length
    };
  }

  async getPastQuestion(id: string): Promise<PastQuestion> {
    await new Promise(resolve => setTimeout(resolve, 300));

    const pastQuestion = mockPastQuestions.find(pq => pq.id === id);
    if (!pastQuestion) {
      throw new Error('Past question not found');
    }

    return pastQuestion;
  }

  async createPastQuestion(pastQuestionData: Omit<PastQuestion, 'id' | 'createdAt' | 'updatedAt'>): Promise<PastQuestion> {
    await new Promise(resolve => setTimeout(resolve, 1000));

    const newPastQuestion: PastQuestion = {
      id: `pq${Date.now()}`,
      ...pastQuestionData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    mockPastQuestions.push(newPastQuestion);
    return newPastQuestion;
  }

  async addAnswer(pastQuestionId: string, answerData: Omit<Answer, 'id' | 'createdAt'>): Promise<Answer> {
    await new Promise(resolve => setTimeout(resolve, 800));

    const pastQuestion = mockPastQuestions.find(pq => pq.id === pastQuestionId);
    if (!pastQuestion) {
      throw new Error('Past question not found');
    }

    const newAnswer: Answer = {
      id: `ans${Date.now()}`,
      ...answerData,
      createdAt: new Date().toISOString(),
    };

    pastQuestion.answers.push(newAnswer);
    pastQuestion.updatedAt = new Date().toISOString();

    return newAnswer;
  }

  async linkExamToPastQuestion(pastQuestionId: string, examId: string): Promise<PastQuestion> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const pastQuestion = mockPastQuestions.find(pq => pq.id === pastQuestionId);
    if (!pastQuestion) {
      throw new Error('Past question not found');
    }

    if (!pastQuestion.linkedExams.includes(examId)) {
      pastQuestion.linkedExams.push(examId);
      pastQuestion.updatedAt = new Date().toISOString();
    }

    return pastQuestion;
  }

  async linkContentToPastQuestion(pastQuestionId: string, contentId: string): Promise<PastQuestion> {
    await new Promise(resolve => setTimeout(resolve, 500));

    const pastQuestion = mockPastQuestions.find(pq => pq.id === pastQuestionId);
    if (!pastQuestion) {
      throw new Error('Past question not found');
    }

    if (!pastQuestion.linkedContents.includes(contentId)) {
      pastQuestion.linkedContents.push(contentId);
      pastQuestion.updatedAt = new Date().toISOString();
    }

    return pastQuestion;
  }
}

export const pastQuestionsService = new PastQuestionsService();
