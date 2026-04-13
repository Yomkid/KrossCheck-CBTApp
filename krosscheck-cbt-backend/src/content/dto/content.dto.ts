// src/content/dto/content.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsUUID, IsEnum, IsObject } from 'class-validator';

export enum ContentType {
  RICH_TEXT = 'rich_text',
  MARKDOWN = 'markdown',
  HTML = 'html',
}

export enum ContentStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export class CreateContentDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  slug: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ 
    required: false, 
    description: 'EditorJS content data as JSON object',
    example: {
      blocks: [
        {
          type: 'paragraph',
          data: { text: 'Hello world' }
        }
      ]
    }
  })
  @IsOptional()
  @IsObject()
  body?: any;

  @ApiProperty({ enum: ContentType })
  @IsEnum(ContentType)
  contentType: ContentType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ required: false, enum: ContentStatus, default: ContentStatus.DRAFT })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class UpdateContentDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ 
    required: false, 
    description: 'EditorJS content data as JSON object',
    example: {
      blocks: [
        {
          type: 'paragraph',
          data: { text: 'Updated content' }
        }
      ]
    }
  })
  @IsOptional()
  @IsObject()
  body?: any;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ required: false, enum: ContentStatus })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;
}

export class ContentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orgId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  slug: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty({ 
    type: Object, 
    additionalProperties: true,
    description: 'EditorJS content data'
  })
  body: any;

  @ApiProperty({ enum: ContentType })
  contentType: string;

  @ApiProperty({ enum: ContentStatus })
  status: string;

  @ApiProperty({ required: false })
  categoryId?: string;

  @ApiProperty({ required: false, type: Object })
  category?: any;

  @ApiProperty()
  createdBy: string;

  @ApiProperty({ required: false })
  updatedBy?: string;

  @ApiProperty({ required: false })
  publishedAt?: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false, type: 'array' })
  versions?: any[];

  @ApiProperty({ required: false, type: 'array' })
  attachments?: any[];
}