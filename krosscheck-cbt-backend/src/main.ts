import './instrument';

import * as bodyParser from 'body-parser';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

dotenv.config();

async function bootstrap() {
  try {
    console.log('[STARTUP 1] Starting KrossCheck NestJS...');

    console.log('[STARTUP 2] Creating Nest application...');
    const app = await NestFactory.create<NestExpressApplication>(AppModule, {
      bodyParser: false,
    });
    console.log('[STARTUP 3] Nest application created successfully.');

    app.useGlobalFilters(new AllExceptionsFilter());

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );

    app.useStaticAssets(join(__dirname, '..', 'uploads'), {
      prefix: '/files/',
    });

    app.use((req, _res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
      console.log('Origin:', req.headers.origin);
      next();
    });

    app.use('/webhook', bodyParser.raw({ type: '*/*' }));
    app.use('/webhook/paystack', bodyParser.raw({ type: '*/*' }));

    app.use(bodyParser.json());
    app.use(bodyParser.urlencoded({ extended: true }));

    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'https://krosscheckapp.com',
      'https://www.krosscheckapp.com',
      'https://srv.krosscheckapp.com',
      'http://localhost:3000',
    ].filter((origin): origin is string => Boolean(origin));

    app.enableCors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`), false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept',
        'Origin',
        'X-Requested-With',
        'Access-Control-Request-Headers',
        'Access-Control-Request-Method',
      ],
      exposedHeaders: ['Content-Disposition'],
    });

    const config = new DocumentBuilder()
      .setTitle('KrossCheck CBT API')
      .setDescription('API documentation for KrossCheck CBT backend')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document);

    const port = Number(process.env.PORT) || 5000;

    console.log(`[STARTUP 4] Listening on TCP port ${port}...`);

    await app.listen(port, '0.0.0.0');

    console.log(`[STARTUP 5] Server listening successfully on port ${port}.`);
  } catch (error) {
    console.error('[STARTUP FAILED] KrossCheck could not start:', error);
    console.error(error instanceof Error ? error.stack : error);
    process.exit(1);
  }
}

bootstrap();