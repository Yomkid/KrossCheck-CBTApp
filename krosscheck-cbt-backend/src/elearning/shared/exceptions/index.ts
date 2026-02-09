import { HttpException, HttpStatus } from '@nestjs/common';

export class CourseNotFoundException extends HttpException {
  constructor(courseId: string) {
    super(`Course with ID ${courseId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class EnrollmentNotFoundException extends HttpException {
  constructor(enrollmentId: string) {
    super(`Enrollment with ID ${enrollmentId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class LessonNotFoundException extends HttpException {
  constructor(lessonId: string) {
    super(`Lesson with ID ${lessonId} not found`, HttpStatus.NOT_FOUND);
  }
}

export class UnauthorizedException extends HttpException {
  constructor(message = 'You are not authorized to perform this action') {
    super(message, HttpStatus.FORBIDDEN);
  }
}

export class ResourceAlreadyExistsException extends HttpException {
  constructor(resource: string) {
    super(`${resource} already exists`, HttpStatus.CONFLICT);
  }
}

export class ValidationException extends HttpException {
  constructor(errors: string[]) {
    super({ message: 'Validation failed', errors }, HttpStatus.BAD_REQUEST);
  }
}

export class PaymentRequiredException extends HttpException {
  constructor(message = 'Payment is required to access this resource') {
    super(message, HttpStatus.PAYMENT_REQUIRED);
  }
}