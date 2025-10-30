// types/content.ts
export interface Content {
  id: string;
  title: string;
  content: string;
  type: 'article' | 'story' | 'tutorial' | 'guide';
  wordCount: number;
  readingTime: number;
  tags: string[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}