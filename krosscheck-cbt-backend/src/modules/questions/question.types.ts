// src/modules/questions/question.types.ts
export interface Media {
  type: 'image' | 'audio' | 'video';
  url: string;
}

export interface QuestionOption {
  key: string;  // "A", "B", "C"...
  text: string;
  media?: Media;
}

export interface QuestionDto {
  id?: string;
  orgId?: string;
  text: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_BLANK' | string;
  options: QuestionOption[];
  answer: string | string[];
  explanation?: string;
  difficulty?: string;
  tags?: string[];
  media?: Media;
}
