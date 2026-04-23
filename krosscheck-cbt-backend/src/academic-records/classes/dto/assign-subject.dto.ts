import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export class AssignSubjectDto {
  @ApiProperty({ description: 'Subject ID to assign to this class' })
  @IsUUID()
  subjectId: string;

  @ApiPropertyOptional({ description: 'User ID of the teacher responsible for this subject' })
  @IsOptional()
  @IsUUID()
  teacherId?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}