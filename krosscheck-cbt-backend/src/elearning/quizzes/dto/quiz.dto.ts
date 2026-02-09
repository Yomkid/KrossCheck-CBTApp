import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsString, IsOptional, IsNotEmpty, IsBoolean,
    IsNumber, Min, Max, IsEnum, IsArray, ValidateNested,
    IsObject
} from 'class-validator';
import { Type } from 'class-transformer';

export enum QuestionType {
    MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
    TRUE_FALSE = 'TRUE_FALSE',
    SHORT_ANSWER = 'SHORT_ANSWER',
    ESSAY = 'ESSAY',
    MATCHING = 'MATCHING',
    FILL_IN_BLANK = 'FILL_IN_BLANK'
}

export enum QuizStatus {
    DRAFT = 'DRAFT',
    PUBLISHED = 'PUBLISHED',
    ARCHIVED = 'ARCHIVED'
}

export class QuizQuestionDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    question: string;

    @ApiProperty({ enum: QuestionType })
    @IsEnum(QuestionType)
    type: QuestionType;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    options?: any[]; // For multiple choice, matching, etc.

    @ApiProperty()
    @IsNotEmpty()
    correctAnswer: any; // Can be string, array, or object depending on type

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    points?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    explanation?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
}

export class CreateQuizDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    title: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    lessonId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    moduleId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    passingScore?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    timeLimit?: number; // in minutes

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(1)
    maxAttempts?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    showAnswers?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    shuffleQuestions?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    shuffleOptions?: boolean;

    @ApiPropertyOptional({ enum: QuizStatus })
    @IsOptional()
    @IsEnum(QuizStatus)
    status?: QuizStatus;

    @ApiPropertyOptional({ type: [QuizQuestionDto] })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => QuizQuestionDto)
    questions?: QuizQuestionDto[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];
}

export class UpdateQuizDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    title?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    passingScore?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    timeLimit?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(1)
    maxAttempts?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    showAnswers?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    shuffleQuestions?: boolean;

    @ApiPropertyOptional({ enum: QuizStatus })
    @IsOptional()
    @IsEnum(QuizStatus)
    status?: QuizStatus;
}

export class SubmitQuizDto {
    @ApiProperty({ type: Object })
    @IsObject()
    answers: Record<string, any>; // questionId -> answer
}

export class QuizFilterDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    lessonId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    moduleId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    courseId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    status?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    published?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    search?: string;
}

export class QuizResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    title: string;

    @ApiPropertyOptional()
    description?: string;

    @ApiPropertyOptional()
    lessonId?: string;

    @ApiPropertyOptional()
    moduleId?: string;

    @ApiProperty()
    passingScore: number;

    @ApiPropertyOptional()
    timeLimit?: number;

    @ApiPropertyOptional()
    maxAttempts?: number;

    @ApiProperty()
    showAnswers: boolean;

    @ApiProperty()
    shuffleQuestions: boolean;

    @ApiProperty()
    status: QuizStatus;

    @ApiProperty()
    questionCount: number;

    @ApiProperty()
    totalPoints: number;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;

    @ApiProperty()
    questions?: QuizQuestionResponseDto[];

    @ApiProperty()
    attempts?: QuizAttemptResponseDto[];

    @ApiProperty()
    userAttempts?: number;

    @ApiProperty()
    bestScore?: number;
}

export class QuizQuestionResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    question: string;

    @ApiProperty({ enum: QuestionType })
    type: QuestionType;

    @ApiPropertyOptional()
    options?: any[];

    @ApiPropertyOptional()
    correctAnswer?: any;

    @ApiProperty()
    points: number;

    @ApiPropertyOptional()
    explanation?: string;

    @ApiProperty()
    order: number;

    @ApiProperty()
    createdAt: Date;
}

export class QuizAttemptResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    quizId: string;

    @ApiProperty()
    userId: string;

    @ApiPropertyOptional()
    score?: number;

    @ApiPropertyOptional()
    percentage?: number;

    @ApiPropertyOptional()
    passed?: boolean;

    @ApiProperty()
    startedAt: Date;

    @ApiPropertyOptional()
    submittedAt?: Date;

    @ApiProperty()
    timeSpent?: number; // in seconds

    @ApiProperty()
    answers: QuizAnswerResponseDto[];

    @ApiProperty()
    user: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
    };
}

export class QuizAnswerResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    questionId: string;

    @ApiProperty()
    answer: any;

    @ApiPropertyOptional()
    isCorrect?: boolean;

    @ApiProperty()
    points?: number;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    question: {
        id: string;
        question: string;
        type: QuestionType;
        points: number;
        explanation?: string;
    };
}

export class QuizStatisticsDto {
    @ApiProperty()
    quizId: string;

    @ApiProperty()
    title: string;

    @ApiProperty()
    totalAttempts: number;

    @ApiProperty()
    uniqueAttempts: number;

    @ApiProperty()
    averageScore: number;

    @ApiProperty()
    averagePercentage: number;

    @ApiProperty()
    passRate: number;

    @ApiProperty()
    averageTimeSpent: number; // in minutes

    @ApiProperty()
    questionStatistics: QuestionStatisticsDto[];
}

export class QuestionStatisticsDto {
    @ApiProperty()
    questionId: string;

    @ApiProperty()
    question: string;

    @ApiProperty()
    type: QuestionType;

    @ApiProperty()
    correctAnswers: number;

    @ApiProperty()
    totalAttempts: number;

    @ApiProperty()
    accuracy: number;

    @ApiProperty()
    averagePoints: number;
}