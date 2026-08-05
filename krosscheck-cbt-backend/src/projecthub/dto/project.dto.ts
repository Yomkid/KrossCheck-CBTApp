import {
    IsString,
    IsOptional,
    IsArray,
    IsEnum,
    IsBoolean,
    IsNumber,
    Min,
    Max,
    MaxLength,
    MinLength,
    IsInt,
    IsPositive,
    IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProjectType, ProjectHubStatus, LicenseType, DeliverableType } from '../../types/projecthub.types';

export class CreateProjectDto {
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
    @MaxLength(300)
    shortDescription?: string;

    @IsEnum(ProjectType)
    category: ProjectType;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @IsNumber()
    @Min(0)
    price: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    originalPrice?: number;

    @IsOptional()
    @IsEnum(LicenseType)
    licenseType?: LicenseType;

    @IsOptional()
    @IsString()
    institutionLevel?: string; // ND, HND, BSc, MSc

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    techStack?: string[];

    @IsOptional()
    @IsInt()
    @Min(1)
    chapters?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    pageCount?: number;

    @IsOptional()
    @IsString()
    language?: string;

    @IsOptional()
    @IsString()
    previewFileUrl?: string;

    @IsOptional()
    @IsString()
    thumbnailUrl?: string;

    @IsOptional()
    @IsArray()
    files?: ProjectFileDto[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    topicIds?: string[];
}

export class ProjectFileDto {
    @IsString()
    label: string;

    @IsString()
    fileUrl: string;

    @IsEnum(DeliverableType)
    type: DeliverableType;

    @IsOptional()
    @IsInt()
    sizeBytes?: number;

    @IsOptional()
    @IsBoolean()
    isPreview?: boolean;
}

export class UpdateProjectDto {
    @IsOptional()
    @IsString()
    @MinLength(5)
    @MaxLength(200)
    title?: string;

    @IsOptional()
    @IsString()
    @MinLength(20)
    @MaxLength(5000)
    description?: string;

    @IsOptional()
    @IsString()
    @MaxLength(300)
    shortDescription?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @IsOptional()
    @IsNumber()
    @Min(0)
    price?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    originalPrice?: number;

    @IsOptional()
    @IsEnum(LicenseType)
    licenseType?: LicenseType;

    @IsOptional()
    @IsString()
    institutionLevel?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    techStack?: string[];

    @IsOptional()
    @IsInt()
    chapters?: number;

    @IsOptional()
    @IsInt()
    pageCount?: number;

    @IsOptional()
    @IsString()
    previewFileUrl?: string;

    @IsOptional()
    @IsString()
    thumbnailUrl?: string;
}

export class PublishProjectDto {
    @IsBoolean()
    publish: boolean;
}

export class ProjectQueryDto {
    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsEnum(ProjectType)
    category?: ProjectType;

    @IsOptional()
    @IsEnum(ProjectHubStatus)
    status?: ProjectHubStatus;

    @IsOptional()
    @IsString()
    institutionLevel?: string;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    minPrice?: number;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    maxPrice?: number;

    @IsOptional()
    @IsString()
    tag?: string;

    @IsOptional()
    @IsBoolean()
    isFeatured?: boolean;

     @IsOptional()
    @IsUUID()
    creatorId?: string;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @Min(1)
    @Max(100)
    limit?: number = 20;

    @IsOptional()
    @IsString()
    sortBy?: 'price' | 'rating' | 'sales' | 'createdAt';

    @IsOptional()
    @IsString()
    sortOrder?: 'asc' | 'desc';
}
