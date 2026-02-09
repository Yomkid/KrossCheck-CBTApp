import { NotFoundException } from '@nestjs/common';

export class EnrollmentNotFoundException extends NotFoundException {
  constructor(enrollmentId?: string) {
    super(
      enrollmentId 
        ? `Enrollment with ID ${enrollmentId} not found` 
        : 'Enrollment not found'
    );
  }
}