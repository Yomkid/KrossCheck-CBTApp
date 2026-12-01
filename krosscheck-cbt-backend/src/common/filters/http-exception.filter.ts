// src/common/filters/http-exception.filter.ts
import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { AxiosError } from 'axios';
import * as Sentry from '@sentry/node';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'An unexpected error occurred';
        let details: string | undefined;
        let errorCode: string | undefined;
        let retryable = false;

        // 1️⃣ Handle NestJS HTTP Exceptions
        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (typeof exceptionResponse === 'string') {
                message = exceptionResponse;
            } else if (typeof exceptionResponse === 'object') {
                const responseObj = exceptionResponse as Record<string, any>;
                message = responseObj.message || message;
                details = responseObj.details || responseObj.error;
                errorCode = responseObj.errorCode || responseObj.code;
            }
        }
        // 2️⃣ Handle Axios/Network Errors (ANY third-party API)
        else if (this.isAxiosError(exception)) {
            const result = this.handleAxiosError(exception, request);
            status = result.status;
            message = result.message;
            details = result.details;
            errorCode = result.errorCode;
            retryable = result.retryable;
        }
        // 3️⃣ Handle Database Errors
        else if (this.isDatabaseError(exception)) {
            const result = this.handleDatabaseError(exception);
            status = result.status;
            message = result.message;
            details = result.details;
            errorCode = result.errorCode;
            retryable = result.retryable;
        }
        // 4️⃣ Handle Timeout Errors
        else if (this.isTimeoutError(exception)) {
            status = HttpStatus.GATEWAY_TIMEOUT;
            message = 'Request timed out';
            details = 'The operation took too long. Please try again.';
            errorCode = 'TIMEOUT';
            retryable = true;
        }
        // 5️⃣ Handle Unknown Errors
        else {
            const errorMessage = exception instanceof Error ? exception.message : String(exception);
            const stackTrace = exception instanceof Error ? exception.stack : undefined;

            this.logger.error(
                `Unhandled exception on ${request.method} ${request.url}: ${errorMessage}`,
                stackTrace,
            );

            message = 'An unexpected error occurred';
            details = 'Something went wrong. Our team has been notified.';
            errorCode = 'INTERNAL_ERROR';
            retryable = false;
        }

        // Send to Sentry for 5xx errors (moved to after error classification)
        if (status >= 500) {
            Sentry.captureException(exception, {
                tags: {
                    endpoint: request.url,
                    method: request.method,
                    userId: request.user?.id,
                    statusCode: status,
                },
                extra: {
                    errorCode,
                    details,
                    timestamp: new Date().toISOString(),
                },
            });
        }

        // 6️⃣ Log error for debugging (exclude sensitive data)
        const rawErrorInfo =
            exception instanceof Error
                ? `${exception.name}: ${exception.message}`
                : String(exception);
        const prismaMeta =
            (exception as any)?.code || (exception as any)?.meta
                ? JSON.stringify({
                    code: (exception as any)?.code,
                    meta: (exception as any)?.meta,
                })
                : undefined;

        this.logger.error(
            `[${errorCode || 'UNKNOWN'}] ${request.method} ${request.url} - ${status} | ${message}${details ? ` | ${details}` : ''} | raw=${rawErrorInfo}${prismaMeta ? ` | prisma=${prismaMeta}` : ''}`,
            exception instanceof Error ? exception.stack : undefined,
        );

        // 7️⃣ Send user-friendly response
        response.status(status).json({
            statusCode: status,
            message,
            details,
            errorCode,
            retryable,
            timestamp: new Date().toISOString(),
            path: request.url,
            // Only in development
            ...(process.env.NODE_ENV === 'development' && {
                debug: exception instanceof Error ? exception.message : String(exception),
                stack: exception instanceof Error ? exception.stack : undefined,
            }),
        });
    }

    private handleAxiosError(error: AxiosError, request: any) {
        const url = error.config?.url || 'unknown';
        const serviceName = this.identifyService(url);

        // Network-level errors
        if (error.code === 'ECONNRESET' || error.code === 'ECONNREFUSED') {
            return {
                status: HttpStatus.SERVICE_UNAVAILABLE,
                message: `${serviceName} is temporarily unavailable`,
                details: 'Unable to connect to the service. Please try again shortly.',
                errorCode: 'SERVICE_UNAVAILABLE',
                retryable: true,
            };
        }

        if (error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
            return {
                status: HttpStatus.GATEWAY_TIMEOUT,
                message: 'Service is not responding',
                details: `${serviceName} is taking too long to respond. Please check your connection and try again.`,
                errorCode: 'TIMEOUT',
                retryable: true,
            };
        }

        if (error.code === 'ERR_NETWORK') {
            return {
                status: HttpStatus.BAD_GATEWAY,
                message: 'Network error',
                details: 'Unable to reach the service. Please check your internet connection.',
                errorCode: 'NETWORK_ERROR',
                retryable: true,
            };
        }

        // API responded with error
        if (error.response) {
            const apiStatus = error.response.status;
            const responseData = error.response.data as Record<string, any>;

            // Rate limiting
            if (apiStatus === 429) {
                return {
                    status: HttpStatus.TOO_MANY_REQUESTS,
                    message: 'Too many requests',
                    details: 'Please slow down and try again in a moment.',
                    errorCode: 'RATE_LIMITED',
                    retryable: true,
                };
            }

            // Service unavailable
            if (apiStatus === 503) {
                return {
                    status: HttpStatus.SERVICE_UNAVAILABLE,
                    message: `${serviceName} is currently unavailable`,
                    details: 'The service is undergoing maintenance. Please try again later.',
                    errorCode: 'SERVICE_UNAVAILABLE',
                    retryable: true,
                };
            }

            // Bad gateway
            if (apiStatus === 502 || apiStatus === 504) {
                return {
                    status: HttpStatus.BAD_GATEWAY,
                    message: `${serviceName} error`,
                    details: 'The service is experiencing issues. Please try again.',
                    errorCode: 'GATEWAY_ERROR',
                    retryable: true,
                };
            }

            // Client errors (4xx)
            if (apiStatus >= 400 && apiStatus < 500) {
                const apiMessage = responseData?.message || responseData?.error || 'Invalid request';
                const errorDetails = responseData?.details || apiMessage;

                return {
                    status: apiStatus,
                    message: 'Request failed',
                    details: errorDetails,
                    errorCode: 'CLIENT_ERROR',
                    retryable: false,
                };
            }

            // Server errors (5xx)
            return {
                status: HttpStatus.BAD_GATEWAY,
                message: `${serviceName} server error`,
                details: 'The service encountered an error. Please try again later.',
                errorCode: 'SERVER_ERROR',
                retryable: true,
            };
        }

        // Unknown axios error
        return {
            status: HttpStatus.BAD_GATEWAY,
            message: 'Service connection failed',
            details: 'Unable to connect to external service. Please try again.',
            errorCode: 'CONNECTION_ERROR',
            retryable: true,
        };
    }

    private handleDatabaseError(error: any) {
        // Prisma errors
        if (error.code?.startsWith('P')) {
            switch (error.code) {
                case 'P2002':
                    return {
                        status: HttpStatus.CONFLICT,
                        message: 'Duplicate entry',
                        details: 'A record with this information already exists.',
                        errorCode: 'DUPLICATE_ENTRY',
                        retryable: false,
                    };
                case 'P2025':
                    return {
                        status: HttpStatus.NOT_FOUND,
                        message: 'Record not found',
                        details: 'The requested record does not exist.',
                        errorCode: 'RECORD_NOT_FOUND',
                        retryable: false,
                    };
                case 'P1001':
                    return {
                        status: HttpStatus.SERVICE_UNAVAILABLE,
                        message: 'Database connection failed',
                        details: 'Unable to connect to database. Please try again shortly.',
                        errorCode: 'DATABASE_CONNECTION_ERROR',
                        retryable: true,
                    };
                case 'P1017':
                    return {
                        status: HttpStatus.SERVICE_UNAVAILABLE,
                        message: 'Database connection closed',
                        details: 'Database connection was closed. Please try again.',
                        errorCode: 'DATABASE_CONNECTION_CLOSED',
                        retryable: true,
                    };
                default:
                    return {
                        status: HttpStatus.INTERNAL_SERVER_ERROR,
                        message: 'Database error',
                        details: 'A database error occurred. Please try again.',
                        errorCode: 'DATABASE_ERROR',
                        retryable: true,
                    };
            }
        }

        // Generic database errors
        if (error.message?.includes('database') || error.message?.includes('connection pool')) {
            return {
                status: HttpStatus.SERVICE_UNAVAILABLE,
                message: 'Database temporarily unavailable',
                details: 'We\'re experiencing technical difficulties. Please try again in a moment.',
                errorCode: 'DATABASE_UNAVAILABLE',
                retryable: true,
            };
        }

        return {
            status: HttpStatus.INTERNAL_SERVER_ERROR,
            message: 'Database error',
            details: 'An unexpected database error occurred.',
            errorCode: 'DATABASE_ERROR',
            retryable: true,
        };
    }

    private identifyService(url: string): string {
        if (url.includes('paystack')) return 'Payment service';
        if (url.includes('vtpass')) return 'PIN vending service';
        if (url.includes('sendgrid') || url.includes('mailgun')) return 'Email service';
        if (url.includes('twilio')) return 'SMS service';
        if (url.includes('cloudinary')) return 'Image service';
        if (url.includes('aws') || url.includes('s3')) return 'Storage service';
        if (url.includes('stripe')) return 'Payment service';
        if (url.includes('flutterwave')) return 'Payment service';
        return 'External service';
    }

    private isAxiosError(error: any): error is AxiosError {
        return error?.isAxiosError === true ||
            (error?.config?.url !== undefined && error?.response !== undefined);
    }

    private isDatabaseError(error: any): boolean {
        // Prisma errors
        if (error?.code?.startsWith('P')) {
            return true;
        }

        // Database connection errors
        if (error?.message?.includes('database') ||
            error?.message?.includes('connection pool') ||
            error?.message?.includes('connect ECONNREFUSED') ||
            error?.message?.includes('Connection refused')) {
            return true;
        }

        return false;
    }

    private isTimeoutError(error: any): boolean {
        return (
            error?.code === 'ETIMEDOUT' ||
            error?.message?.includes('timeout') ||
            error?.message?.includes('timed out') ||
            error?.message?.includes('Request timeout')
        );
    }
}