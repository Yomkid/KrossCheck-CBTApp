// src/common/filters/validation-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(BadRequestException)
export class ValidationExceptionFilter implements ExceptionFilter {
  catch(exception: BadRequestException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const exceptionResponse: any = exception.getResponse();

    // If it's a validation error (array of messages)
    if (
      typeof exceptionResponse === 'object' &&
      Array.isArray(exceptionResponse.message)
    ) {
      const errors = exceptionResponse.message;
      
      return response.status(400).json({
        statusCode: 400,
        message: this.getCleanMessage(errors),
        error: 'Bad Request',
      });
    }

    // Pass through custom errors unchanged
    response.status(400).json(exceptionResponse);
  }

  private getCleanMessage(errors: string[]): string {
    const firstError = errors[0];

    // Phone validation
    if (firstError.includes('phone')) {
      return 'Please provide a valid phone number';
    }

    // Email validation
    if (firstError.includes('email')) {
      return 'Please provide a valid email address';
    }

    // Required field
    if (firstError.includes('should not be empty') || firstError.includes('is required')) {
      const field = firstError.split(' ')[0];
      return `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
    }

    // Type validation
    if (firstError.includes('must be a')) {
      const field = firstError.split(' ')[0];
      return `${field.charAt(0).toUpperCase() + field.slice(1)} is invalid`;
    }

    // Default
    return 'Please check your input and try again';
  }
}