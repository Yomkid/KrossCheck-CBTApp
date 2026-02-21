// src/activities/dto/activity.dto.ts
export class ActivityUserDto {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatar: string | null;
}

export class ActivityExamDto {
  id: string;
  title: string;
  duration: number | null;
  passingScore: number | null;
}

export class ActivityMetadataDto {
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

export class ActivityDto {
  id: string;
  type: 'EXAM_STARTED' | 'EXAM_COMPLETED' | 'COURSE_ENROLLMENT';
  user: ActivityUserDto;
  exam?: ActivityExamDto; // Optional because course enrollments don't have exams
  metadata: ActivityMetadataDto;
  timestamp: Date;
}

export class ActivitiesResponseDto {
  data: ActivityDto[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}