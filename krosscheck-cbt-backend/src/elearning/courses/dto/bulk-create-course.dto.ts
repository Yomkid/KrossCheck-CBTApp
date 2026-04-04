// backend/src/courses/dto/bulk-create-course.dto.ts
import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateCourseDto } from './course.dto';  // ← Changed from './create-course.dto'

export class BulkCreateCourseDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCourseDto)
  courses: CreateCourseDto[];
}