import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsString, IsOptional, IsNotEmpty, IsBoolean, 
  IsArray, IsEnum, IsNumber, Min, Max 
} from 'class-validator';
import { Type } from 'class-transformer';

export enum VoteType {
  UPVOTE = 'UPVOTE',
  DOWNVOTE = 'DOWNVOTE'
}

export class CreateDiscussionForumDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isLocked?: boolean;
}

export class CreateDiscussionThreadDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class CreateDiscussionReplyDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentId?: string;
}

export class UpdateDiscussionThreadDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isLocked?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;
}

export class UpdateDiscussionReplyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isAccepted?: boolean;
}

export class DiscussionFilterDto {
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
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  pinned?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  locked?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

export class VoteDto {
  @ApiProperty({ enum: VoteType })
  @IsEnum(VoteType)
  voteType: VoteType;
}

export class DiscussionForumResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  courseId?: string;

  @ApiPropertyOptional()
  moduleId?: string;

  @ApiPropertyOptional()
  lessonId?: string;

  @ApiProperty()
  isLocked: boolean;

  @ApiProperty()
  threadCount: number;

  @ApiProperty()
  replyCount: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class DiscussionThreadResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  forumId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  isPinned: boolean;

  @ApiProperty()
  isLocked: boolean;

  @ApiProperty()
  viewCount: number;

  @ApiProperty()
  replyCount: number;

  @ApiProperty()
  upvoteCount: number;

  @ApiProperty()
  downvoteCount: number;

  @ApiProperty()
  userVote?: VoteType;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };

  @ApiPropertyOptional()
  latestReply?: {
    id: string;
    content: string;
    userId: string;
    createdAt: Date;
    user: {
      id: string;
      email: string;
      firstName?: string;
      lastName?: string;
    };
  };
}

export class DiscussionReplyResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  threadId: string;

  @ApiProperty()
  userId: string;

  @ApiPropertyOptional()
  parentId?: string;

  @ApiProperty()
  isAccepted: boolean;

  @ApiProperty()
  depth: number;

  @ApiProperty()
  upvoteCount: number;

  @ApiProperty()
  downvoteCount: number;

  @ApiProperty()
  userVote?: VoteType;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
  };

  @ApiPropertyOptional()
  children?: DiscussionReplyResponseDto[];
}