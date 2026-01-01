// src/sentry/sentry.module.ts
import { Module, Global } from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

@Global()
@Module({})
export class SentryModule {
  static forRoot() {
    const dsn = process.env.SENTRY_DSN;
    
    if (dsn) {
      Sentry.init({
        dsn,
        integrations: [
          nodeProfilingIntegration(),
        ],
        tracesSampleRate: 1.0,
        profilesSampleRate: 1.0,
        environment: process.env.NODE_ENV || 'development',
        beforeSend(event) {
          // Remove sensitive data
          delete event.request?.cookies;
          delete event.request?.headers?.authorization;
          return event;
        },
      });
    }
    
    return {
      module: SentryModule,
    };
  }
}