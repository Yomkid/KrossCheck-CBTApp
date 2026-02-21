// types/activity.ts

// Activity User
export interface ActivityUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatar: string | null;
}

// Activity Exam
export interface ActivityExam {
  id: string;
  title: string;
  duration: number | null;
  passingScore: number | null;
}

// Activity Metadata
export interface ActivityMetadata {
  // Exam attempt fields
  score?: number | null;
  percentage?: number | null;
  passed?: boolean | null;
  startedAt: Date;
  completedAt?: Date | null;
  duration?: number;
  
  // Course enrollment fields
  progress?: number;
  status?: string;
}

// Base Activity
export interface BaseActivity {
  id: string;
  user: ActivityUser;
  metadata: ActivityMetadata;
  timestamp: Date;
}

// Exam Started Activity
export interface ExamStartedActivity extends BaseActivity {
  type: 'EXAM_STARTED';
  exam: ActivityExam;
}

// Exam Completed Activity
export interface ExamCompletedActivity extends BaseActivity {
  type: 'EXAM_COMPLETED';
  exam: ActivityExam;
}

// Course Enrollment Activity
export interface CourseEnrollmentActivity extends BaseActivity {
  type: 'COURSE_ENROLLMENT';
  // No exam field for course enrollments
}

// Union type for all activities
export type Activity = 
  | ExamStartedActivity 
  | ExamCompletedActivity 
  | CourseEnrollmentActivity;

// Create Activity Request Types
export type CreateExamActivityRequest = {
  type: 'EXAM_STARTED' | 'EXAM_COMPLETED';
  examId: string;
  metadata: Partial<ActivityMetadata>;
};

export type CreateCourseActivityRequest = {
  type: 'COURSE_ENROLLMENT';
  courseId: string;
  metadata: Partial<ActivityMetadata>;
};

export type CreateActivityRequest = CreateExamActivityRequest | CreateCourseActivityRequest;

// Activities response with pagination
export interface ActivitiesResponse {
  data: Activity[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Activity Filters
export interface ActivityFilters {
  type?: 'EXAM_STARTED' | 'EXAM_COMPLETED' | 'COURSE_ENROLLMENT';
  userId?: string;
  sectorId?: string;
  examId?: string;
  fromDate?: Date;
  toDate?: Date;
  limit?: number;
  page?: number;
}

// Recent Activity (simplified for feeds)
export interface RecentActivityUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatar: string | null;
}

export interface RecentActivityExam {
  id: string;
  title: string;
}

export interface RecentActivity {
  id: string;
  type: 'EXAM_COMPLETED';
  user: RecentActivityUser;
  exam: RecentActivityExam;
  score: number;
  percentage: number;
  passed: boolean;
  timestamp: Date;
}

// API Response Wrapper
export interface ApiResponse<T> {
  data: T;
  message?: string;
  statusCode: number;
}