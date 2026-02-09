import { NotFoundException } from '@nestjs/common';

export class CourseNotFoundException extends NotFoundException {
  constructor(courseId?: string) {
    super(
      courseId 
        ? `Course with ID ${courseId} not found` 
        : 'Course not found'
    );
  }
}