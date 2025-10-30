// types/past-question.ts
export interface PastQuestion {
  uploadedBy: string;
  id: string;
  title: string;
  description: string;
  year: number;
  subject: string;
  institution: string;
  courseCode: string;
  thumbnail?: string;
  questionFile: '/assets/pdf/math.pdf'; // Placeholder URL
  // questionFile: string; // PDF file URL
  questionFileSize: string;
  questionPages: number;
  answers: Answer[];
  linkedExams: string[];
  linkedContents: string[];
  tags: string[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Answer {
  id: string;
  pastQuestionId: string;
  type: 'pdf' | 'doc' | 'image' | 'text';
  content: string; // For text answers or file URL for media
  fileSize?: string;
  pages?: number;
  isVerified: boolean;
  uploadedBy: string;
  createdAt: string;
}

export interface PastQuestionContent {
  id: string;
  title: string;
  type: 'explanation' | 'solution' | 'notes' | 'summary';
  content: string;
  pastQuestionId: string;
  isPublished: boolean;
  createdAt: string;
}