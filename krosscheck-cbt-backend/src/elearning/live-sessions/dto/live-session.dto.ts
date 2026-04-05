import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsString, IsOptional, IsNotEmpty, IsBoolean,
    IsNumber, Min, IsDateString, IsEnum, IsArray,
    IsObject, ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';

export enum SessionStatus {
    SCHEDULED = 'SCHEDULED',
    LIVE = 'LIVE',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED'
}

export enum Platform {
    ZOOM = 'ZOOM',
    GOOGLE_MEET = 'GOOGLE_MEET',
    MICROSOFT_TEAMS = 'MICROSOFT_TEAMS',
    CUSTOM = 'CUSTOM'
}

export enum AttendanceStatus {
    REGISTERED = 'REGISTERED',
    ATTENDED = 'ATTENDED',
    ABSENT = 'ABSENT',
    CANCELLED = 'CANCELLED'
}

export class CreateLiveSessionDto {
    // @ApiProperty()
    // @IsString()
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
    courseId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    moduleId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    lessonId?: string;

    @ApiProperty()
    @IsDateString()
    scheduledAt: string;

    @ApiProperty()
    @IsNumber()
    @Min(1)
    duration: number; // in minutes

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    meetingUrl?: string;

    @ApiPropertyOptional({ enum: Platform })
    @IsOptional()
    @IsEnum(Platform)
    platform?: Platform;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    platformMeetingId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(1)
    maxParticipants?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    requireRegistration?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
}

export class UpdateLiveSessionDto {
    @ApiProperty()
    @IsString()
    id: string;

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
    @IsDateString()
    scheduledAt?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(1)
    duration?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    meetingUrl?: string;

    @ApiPropertyOptional({ enum: Platform })
    @IsOptional()
    @IsEnum(Platform)
    platform?: Platform;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    recordingUrl?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(1)
    maxParticipants?: number;

    @ApiPropertyOptional({ enum: SessionStatus })
    @IsOptional()
    @IsEnum(SessionStatus)
    status?: SessionStatus;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    requireRegistration?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;
}

export class RegisterForSessionDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    email?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    name?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    note?: string;
}

export class UpdateAttendanceDto {
    @ApiProperty({ enum: AttendanceStatus })
    @IsEnum(AttendanceStatus)
    status: AttendanceStatus;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    durationMins?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    notes?: string;
}

export class LiveSessionFilterDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    courseId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    moduleId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    lessonId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    instructorId?: string;

    @ApiPropertyOptional({ enum: SessionStatus })
    @IsOptional()
    @IsEnum(SessionStatus)
    status?: SessionStatus;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    fromDate?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDateString()
    toDate?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    upcoming?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    past?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    search?: string;
}

export class LiveSessionResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    title: string;

    @ApiPropertyOptional()
    description?: string;

    @ApiPropertyOptional()
    courseId?: string;

    @ApiPropertyOptional()
    moduleId?: string;

    @ApiPropertyOptional()
    lessonId?: string;

    @ApiProperty()
    instructorId: string;

    @ApiProperty()
    scheduledAt: Date;

    @ApiProperty()
    duration: number;

    @ApiPropertyOptional()
    meetingUrl?: string;

    @ApiPropertyOptional()
    recordingUrl?: string;

    @ApiPropertyOptional()
    maxParticipants?: number;

    @ApiProperty({ enum: SessionStatus })
    status: SessionStatus;

    @ApiPropertyOptional({ enum: Platform })
    platform?: Platform;

    @ApiPropertyOptional()
    platformMeetingId?: string;

    @ApiProperty()
    requireRegistration: boolean;

    @ApiProperty()
    isPublic: boolean;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;

    @ApiProperty()
    instructor: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
        avatar?: string;
    };

    @ApiPropertyOptional()
    course?: {
        id: string;
        title: string;
    };

    @ApiPropertyOptional()
    module?: {
        id: string;
        title: string;
    };

    @ApiPropertyOptional()
    lesson?: {
        id: string;
        title: string;
    };

    @ApiProperty()
    attendeeCount: number;

    @ApiProperty()
    registeredCount: number;

    @ApiProperty()
    attendedCount: number;

    @ApiProperty()
    isRegistered: boolean;

    @ApiProperty()
    attendanceStatus?: AttendanceStatus;
}

export class SessionAttendeeResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    sessionId: string;

    @ApiProperty()
    userId: string;

    @ApiPropertyOptional()
    joinedAt?: Date;

    @ApiPropertyOptional()
    leftAt?: Date;

    @ApiPropertyOptional()
    durationMins?: number;

    @ApiProperty({ enum: AttendanceStatus })
    status: AttendanceStatus;

    @ApiProperty()
    user: {
        id: string;
        email: string;
        firstName?: string;
        lastName?: string;
        avatar?: string;
    };

    @ApiProperty()
    session: {
        id: string;
        title: string;
        scheduledAt: Date;
        duration: number;
    };
}

export class LiveSessionStatisticsDto {
    @ApiProperty()
    totalSessions: number;

    @ApiProperty()
    upcomingSessions: number;

    @ApiProperty()
    completedSessions: number;

    @ApiProperty()
    totalAttendees: number;

    @ApiProperty()
    averageAttendance: number;

    @ApiProperty()
    averageDuration: number;

    @ApiProperty()
    popularSessions: LiveSessionResponseDto[];
}

export class BulkSessionUpdateDto {
    @ApiProperty({ type: [UpdateLiveSessionDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => UpdateLiveSessionDto)
    sessions: UpdateLiveSessionDto[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    cancelAll?: boolean;
}