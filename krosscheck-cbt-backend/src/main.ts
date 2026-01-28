import "./instrument";

import * as bodyParser from 'body-parser';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationExceptionFilter } from './common/filters/validation-exception.filter';
import { join } from 'path';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

dotenv.config();

function logRoutes(app: INestApplication) {
  const httpAdapter = app.getHttpAdapter();
  const server = httpAdapter.getInstance();

  if (server?._router?.stack) {
    server._router.stack.forEach((layer) => {
      if (layer.route) {
        const path = layer.route.path;
        const methods = Object.keys(layer.route.methods)
          .map((m) => m.toUpperCase())
          .join(', ');
        console.log(`${methods.padEnd(6)} ${path}`);
      }
    });
  }
}

async function bootstrap() {
  // 🚨 CRITICAL: Disable NestJS default body parser
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });


  // ✅ Apply validation filter globally
  app.useGlobalFilters(new ValidationExceptionFilter());
  // Apply global exception filter
  app.useGlobalFilters(new AllExceptionsFilter());


  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true, // IMPORTANT: Auto-convert types
      },
    }),
  );



  /* ============================
     📂 STATIC FILES
  ============================ */
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/files/',
  });

  /* ============================
     📝 REQUEST LOGGING
  ============================ */
  app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
    console.log('Origin:', req.headers.origin);
    next();
  });

  /* ============================
     🔐 PAYSTACK RAW BODY (ONLY)
  ============================ */
  app.use(
    '/api/webhook',  // ✅ Match what Paystack sends
    bodyParser.raw({ type: '*/*' }),
  );

  app.use(
    '/webhook/paystack',  // Only one endpoint
    bodyParser.raw({ type: '*/*' }),
  );
  // app.use(
  //   '/wallet/webhook/paystack',
  //   bodyParser.raw({ type: '*/*' }),
  // );
  // app.use('/payments/webhook', bodyParser.raw({ type: '*/*' })); // raw for Paystack signature


  /* ============================
     📦 NORMAL BODY PARSERS
  ============================ */
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));

  /* ============================
     🌐 CORS CONFIG
  ============================ */
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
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

  /* ============================
     📘 SWAGGER
  ============================ */
  const config = new DocumentBuilder()
    .setTitle('KrossCheck CBT API')
    .setDescription('API documentation for KrossCheck CBT backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  /* ============================
     🚀 START SERVER
  ============================ */
  const port = process.env.PORT || 5000;
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Server running at http://localhost:${port}`);
  console.log(`📂 Serving files at http://localhost:${port}/files`);
}

bootstrap();
