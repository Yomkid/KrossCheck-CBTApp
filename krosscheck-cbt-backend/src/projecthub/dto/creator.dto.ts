import {
    IsString,
    IsOptional,
    IsArray,
    IsEnum,
    IsBoolean,
    IsUrl,
    MinLength,
    MaxLength,
    IsInt,
    Min,
} from 'class-validator';
import { CreatorTrack } from '../../types/projecthub.types';

export class CreateCreatorProfileDto {
    @IsOptional()
    @IsString()
    @MaxLength(1000)
    bio?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    skills?: string[];

    @IsOptional()
    @IsEnum(CreatorTrack)
    tracks?: CreatorTrack;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    portfolioLinks?: string[];

    @IsOptional()
    socialLinks?: {
        github?: string;
        linkedin?: string;
        website?: string;
    };
}

export class UpdateCreatorProfileDto {
    @IsOptional()
    @IsString()
    @MaxLength(1000)
    bio?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    skills?: string[];

    @IsOptional()
    @IsEnum(CreatorTrack)
    tracks?: CreatorTrack;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    portfolioLinks?: string[];

    @IsOptional()
    socialLinks?: {
        github?: string;
        linkedin?: string;
        website?: string;
    };

    @IsOptional()
    @IsBoolean()
    availableForHire?: boolean;
}

export class SubmitVerificationDto {
    @IsArray()
    samples: VerificationSampleDto[];
}

export class VerificationSampleDto {
    @IsString()
    fileUrl: string;

    @IsString()
    type: string; // DeliverableType

    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;
}

export class ReviewVerificationDto {
    @IsEnum(['APPROVED', 'REJECTED'])
    status: 'APPROVED' | 'REJECTED';

    @IsOptional()
    @IsString()
    reviewerNotes?: string;

    @IsOptional()
    @IsString()
    rejectionReason?: string;

    @IsOptional()
    plagiarismScore?: number;
}
