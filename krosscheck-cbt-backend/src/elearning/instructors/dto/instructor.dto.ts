import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNotEmpty, IsUUID, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

// ============================================
// Request DTOs
// ============================================

export class AddCourseInstructorDto {
  @ApiProperty({ description: 'User ID to add as instructor' })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  userId: string;

  @ApiProperty({ description: 'Role ID from the Role table' })
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  roleId: string;
}

export class UpdateCourseInstructorDto {
  @ApiPropertyOptional({ description: 'Role ID from the Role table' })
  @IsOptional()
  @IsString()
  @IsUUID()
  roleId?: string;
}

export class SearchOrgMembersDto {
  @ApiPropertyOptional({ description: 'Search by name or email' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by role name' })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

// ============================================
// Response DTOs
// ============================================

export class OrgMemberResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() userId: string;
  @ApiProperty() email: string;
  @ApiProperty() firstName?: string;
  @ApiProperty() lastName?: string;
  @ApiProperty() avatar?: string;
  @ApiProperty() orgRole: string;
  @ApiProperty() joinedAt: Date;
}

export class CourseInstructorResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() courseId: string;
  @ApiProperty() userId: string;
  @ApiProperty() roleId: string;
  @ApiProperty() roleName: string;
  @ApiProperty() assignedAt: Date;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    avatar: string;
  };
}

export class AvailableRoleDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() description: string | null;
  @ApiProperty() isSystem: boolean;
}

export class PaginatedMembersResponseDto {
  @ApiProperty({ type: [OrgMemberResponseDto] })
  data: OrgMemberResponseDto[];
  @ApiProperty()
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}