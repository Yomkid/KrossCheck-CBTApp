import {
    IsString,
    IsOptional,
    IsArray,
    IsEnum,
    IsBoolean,
    IsNumber,
    IsDateString,
    IsUUID,
    Min,
    Max,
    MaxLength,
    MinLength,
    IsInt,
    IsPositive,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProjectType, DeliverableType } from '../../types/projecthub.types';

// ─── TOPICS ───────────────────────────────────────────────────

export class CreateTopicDto {
    @IsString()
    @MinLength(5)
    @MaxLength(200)
    title: string;

    @IsOptional()
    @IsString()
    @MaxLength(2000)
    description?: string;

    @IsEnum(ProjectType)
    category: ProjectType;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @IsOptional()
    @IsString()
    institutionLevel?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    techStack?: string[];

    @IsOptional()
    @IsEnum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'])
    difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
}

export class TopicQueryDto {
    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsEnum(ProjectType)
    category?: ProjectType;

    @IsOptional()
    @IsString()
    institutionLevel?: string;

    @IsOptional()
    @IsBoolean()
    isTrending?: boolean;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    limit?: number = 20;
}

// ─── REQUESTS (JOB BOARD) ─────────────────────────────────────

export class CreateRequestDto {
    @IsString()
    @MinLength(5)
    @MaxLength(200)
    title: string;

    @IsString()
    @MinLength(20)
    @MaxLength(5000)
    description: string;

    @IsOptional()
    @IsString()
    @MaxLength(2000)
    requirements?: string;

    @IsNumber()
    @Min(500)
    budget: number;

    @IsDateString()
    deadline: string;

    @IsEnum(ProjectType)
    category: ProjectType;

    @IsOptional()
    @IsString()
    institutionLevel?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    techStack?: string[];

    @IsOptional()
    @IsArray()
    @IsEnum(DeliverableType, { each: true })
    deliverableTypes?: DeliverableType[];

    @IsOptional()
    @IsBoolean()
    isPrivate?: boolean;

    @IsOptional()
    @IsUUID()
    topicId?: string;
}

export class RequestQueryDto {
    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsEnum(ProjectType)
    category?: ProjectType;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsString()
    institutionLevel?: string;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    minBudget?: number;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    maxBudget?: number;

    @IsOptional()
    @IsUUID()
    topicId?: string;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    limit?: number = 20;
}

// ─── BIDS ─────────────────────────────────────────────────────

export class CreateBidDto {
    @IsUUID()
    requestId: string;

    @IsNumber()
    @Min(100)
    price: number;

    @IsInt()
    @Min(1)
    @Max(365)
    deliveryDays: number;

    @IsString()
    @MinLength(50)
    @MaxLength(2000)
    proposal: string;

    @IsOptional()
    @IsString()
    sampleUrl?: string;
}

export class UpdateBidDto {
    @IsOptional()
    @IsNumber()
    @Min(100)
    price?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    deliveryDays?: number;

    @IsOptional()
    @IsString()
    @MinLength(50)
    @MaxLength(2000)
    proposal?: string;

    @IsOptional()
    @IsString()
    sampleUrl?: string;
}

export class AcceptBidDto {
    @IsUUID()
    bidId: string;
}

// ─── ORDERS ───────────────────────────────────────────────────

export class BuyProjectDto {
    @IsUUID()
    projectId: string;

    @IsOptional()
    @IsString()
    paymentProvider?: string; // PAYSTACK | WALLET
}

export class RequestRevisionDto {
    @IsString()
    @MinLength(10)
    @MaxLength(2000)
    reason: string;
}

export class ApproveDeliveryDto {
    @IsOptional()
    @IsString()
    @MaxLength(500)
    note?: string;
}

export class OrderQueryDto {
    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsString()
    role?: 'buyer' | 'creator'; // Filter by role in the order

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    limit?: number = 20;
}

// ─── DELIVERABLES ─────────────────────────────────────────────

export class SubmitDeliverableDto {
    @IsArray()
    files: DeliverableFileDto[];

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    note?: string;
}

export class DeliverableFileDto {
    @IsString()
    label: string;

    @IsString()
    fileUrl: string;

    @IsEnum(DeliverableType)
    type: DeliverableType;

    @IsOptional()
    @IsInt()
    sizeBytes?: number;
}

// ─── MILESTONES ───────────────────────────────────────────────

export class CreateMilestoneDto {
    @IsString()
    @MaxLength(200)
    title: string;

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    description?: string;

    @IsOptional()
    @IsDateString()
    dueDate?: string;

    @IsInt()
    @Min(1)
    order: number;
}

export class CompleteMilestoneDto {
    @IsOptional()
    @IsString()
    @MaxLength(500)
    note?: string;
}

// ─── DISPUTES ─────────────────────────────────────────────────

export class CreateDisputeDto {
    @IsString()
    @MinLength(10)
    @MaxLength(500)
    reason: string;

    @IsString()
    @MinLength(20)
    @MaxLength(3000)
    description: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    evidence?: string[]; // Array of file URLs
}

export class ResolveDisputeDto {
    @IsEnum(['REFUND_BUYER', 'RELEASE_CREATOR', 'PARTIAL', 'NO_ACTION'])
    outcome: 'REFUND_BUYER' | 'RELEASE_CREATOR' | 'PARTIAL' | 'NO_ACTION';

    @IsString()
    @MinLength(10)
    @MaxLength(2000)
    resolution: string;

    @IsOptional()
    @IsNumber()
    partialAmount?: number; // For PARTIAL outcome
}

// ─── REVIEWS ──────────────────────────────────────────────────

export class CreateReviewDto {
    @IsInt()
    @Min(1)
    @Max(5)
    rating: number;

    @IsOptional()
    @IsString()
    @MinLength(10)
    @MaxLength(2000)
    comment?: string;

    @IsOptional()
    @IsBoolean()
    isPublic?: boolean;
}

// ─── PAYMENTS ─────────────────────────────────────────────────

export class InitiatePaymentDto {
    @IsUUID()
    orderId: string;

    @IsEnum(['PAYSTACK', 'WALLET'])
    provider: 'PAYSTACK' | 'WALLET';
}

export class VerifyPaymentDto {
    @IsString()
    reference: string;
}

// ─── THREAD MESSAGES (extend your existing discussion system) ─

export class SendProjectMessageDto {
    @IsString()
    @MinLength(1)
    @MaxLength(5000)
    content: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    attachmentUrls?: string[];
}
