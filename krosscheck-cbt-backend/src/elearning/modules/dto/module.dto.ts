import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsString, IsOptional, IsNotEmpty, IsBoolean,
    IsNumber, Min, IsDateString, IsEnum, IsArray
} from 'class-validator';
import { Type } from 'class-transformer';

export enum ModuleType {
    CONTENT = 'CONTENT',
    EXAM = 'EXAM',
    ASSIGNMENT = 'ASSIGNMENT',
    PRACTICE = 'PRACTICE',
    PROJECT = 'PROJECT'
}

export class CreateModuleDto {
    // @ApiProperty()
    // @IsString()
    // @IsNotEmpty()
    // id: string;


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
    courseId: string;

    @ApiPropertyOptional({ enum: ModuleType })
    @IsOptional()
    @IsEnum(ModuleType)
    type?: ModuleType;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    date?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    duration?: number; // in minutes

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isOptional?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    unlockAfterDays?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    examId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    prerequisites?: string[]; // module IDs
}

export class UpdateModuleDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    id: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    title?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ enum: ModuleType })
    @IsOptional()
    @IsEnum(ModuleType)
    type?: ModuleType;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    date?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    duration?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isOptional?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isPublished?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    unlockAfterDays?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    examId?: string;
}

export class ModuleFilterDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    courseId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    published?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    optional?: boolean;

    @ApiPropertyOptional({ enum: ModuleType })
    @IsOptional()
    @IsEnum(ModuleType)
    type?: ModuleType;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    search?: string;
}

export class UpdateModuleOrderDto {
    @ApiProperty({ type: [String] })
    @IsArray()
    @IsString({ each: true })
    moduleIds: string[];
}

export class ModuleResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    title: string;

    @ApiPropertyOptional()
    description?: string;

    @ApiPropertyOptional()
    slug?: string;

    @ApiProperty()
    courseId: string;

    @ApiProperty({ enum: ModuleType })
    type?: ModuleType;

    @ApiProperty()
    order: number;

    @ApiProperty()
    date?: Date;

    @ApiProperty()
    duration?: number;

    @ApiProperty()
    isOptional: boolean;

    @ApiProperty()
    isPublished: boolean;

    @ApiProperty()
    unlockAfterDays?: number;

    @ApiProperty()
    examId?: string;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;

    @ApiProperty()
    course: {
        id: string;
        title: string;
    };

    @ApiProperty()
    exam?: any;

    @ApiProperty()
    lessonCount: number;

    @ApiProperty()
    assignmentCount: number;

    @ApiProperty()
    quizCount: number;

    @ApiProperty()
    completedLessons: number;

    @ApiProperty()
    totalLessons: number;

    @ApiProperty()
    progress: number;
}

export class ModuleStatisticsDto {
    @ApiProperty()
    moduleId: string;

    @ApiProperty()
    title: string;

    @ApiProperty()
    totalStudents: number;

    @ApiProperty()
    completedStudents: number;

    @ApiProperty()
    completionRate: number;

    @ApiProperty()
    averageTimeSpent: number; // in minutes

    @ApiProperty()
    averageScore?: number;

    @ApiProperty()
    engagementRate: number;
}

export class BulkModuleUpdateDto {
    @ApiProperty({ type: [UpdateModuleDto] })
    @IsArray()
    modules: UpdateModuleDto[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    publishAll?: boolean;
}