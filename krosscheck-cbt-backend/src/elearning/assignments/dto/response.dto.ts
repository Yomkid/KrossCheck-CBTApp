// src/elearning/assignments/dto/response.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AssignmentResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Introduction to Programming Assignment' })
  title: string;

  @ApiPropertyOptional({ example: 'Complete the programming exercises...' })
  description?: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  moduleId: string;

  @ApiPropertyOptional({ example: 'https://example.com/assignment.pdf' })
  fileUrl?: string;

  @ApiPropertyOptional({ example: '2024-12-31T23:59:59.999Z' })
  dueDate?: Date;

  @ApiPropertyOptional({ example: 100 })
  totalMarks?: number;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;

  @ApiPropertyOptional()
  submissionCount?: number;

  @ApiPropertyOptional()
  gradedCount?: number;
}

export class AssignmentSubmissionResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  assignmentId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  userId: string;

  @ApiPropertyOptional({ example: 'https://example.com/submission.pdf' })
  fileUrl?: string;

  @ApiPropertyOptional({ example: 85 })
  grade?: number;

  @ApiPropertyOptional({ example: 'Excellent work!' })
  feedback?: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  submittedAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: Date;

  @ApiPropertyOptional()
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export class AssignmentStatisticsDto {
  @ApiProperty({ example: 50 })
  totalSubmissions: number;

  @ApiProperty({ example: 45 })
  gradedSubmissions: number;

  @ApiProperty({ example: 78.5 })
  averageGrade: number;

  @ApiProperty({ example: 100 })
  highestGrade: number;

  @ApiProperty({ example: 40 })
  lowestGrade: number;

  @ApiProperty({ example: 90 })
  submissionRate: number;
}

export class StudentPerformanceDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  assignmentId: string;

  @ApiProperty({ example: 'Introduction to Programming Assignment' })
  assignmentTitle: string;

  @ApiProperty({ example: 'Module 1: Basics' })
  moduleTitle: string;

  @ApiProperty({ example: 'Introduction to Computer Science' })
  courseTitle: string;

  @ApiPropertyOptional({ example: 85 })
  grade?: number;

  @ApiPropertyOptional({ example: 100 })
  totalMarks?: number;

  @ApiPropertyOptional({ example: 85 })
  percentage?: number;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  submittedAt: Date;

  @ApiPropertyOptional({ example: 'Good work!' })
  feedback?: string;
}