export class Course {
  id: string;
  orgId: string;
  title: string;
  slug: string;
  description?: string;
  thumbnail?: string;
  level?: string;
  duration?: number;
  price?: number;
  status: string;
  publishedAt?: Date;
  certificateId?: string;
  finalExamId?: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;

  // Relations
  org?: any;
  modules?: any[];
  enrollments?: any[];
  attachments?: any[];
  certificate?: any;
  finalExam?: any;
  instructors?: any[];
  reviews?: any[];
}