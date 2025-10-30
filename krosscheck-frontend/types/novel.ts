// types/novel.ts
export interface Novel {
  id: string;
  title: string;
  description: string;
  coverImage?: string;
  author: string;
  genre: string;
  status: 'ongoing' | 'completed' | 'hiatus';
  chapters: Chapter[];
  totalChapters: number;
  readChapters: number;
  rating: number;
  readCount: number;
  isPublished: boolean;
  tags: string[];
  // New fields for CBT integration
  linkedExams: string[]; // Array of exam IDs
  examCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  novelId: string;
  title: string;
  content: string;
  chapterNumber: number;
  wordCount: number;
  isPublished: boolean;
  isFree: boolean;
  readingTime: number;
  // New field for exam linking
  linkedExamId?: string; // Optional exam ID for chapter-specific practice
  createdAt: string;
  updatedAt: string;
}

export interface ReadingProgress {
  novelId: string;
  chapterId: string;
  currentChapter: number;
  progress: number;
  lastReadAt: string;
}