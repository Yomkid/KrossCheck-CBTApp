// src/activities/dto/recent-activity.dto.ts
export class RecentActivityUserDto {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatar: string | null;
}

export class RecentActivityExamDto {
  id: string;
  title: string;
}

export class RecentActivityDto {
  id: string;
  type: 'EXAM_COMPLETED';
  user: RecentActivityUserDto;
  exam: RecentActivityExamDto;
  score: number;
  percentage: number;
  passed: boolean;
  timestamp: Date;
}