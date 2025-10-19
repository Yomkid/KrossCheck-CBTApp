// In your main.ts - FIXED VERSION
import * as bodyParser from 'body-parser';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

dotenv.config();

function logRoutes(app: INestApplication) {
  const httpAdapter = app.getHttpAdapter();
  const server = httpAdapter.getInstance();

  if (server._router && server._router.stack) {
    server._router.stack.forEach((layer) => {
      if (layer.route) {
        const path = layer.route?.path;
        const methods = Object.keys(layer.route.methods)
          .map((m) => m.toUpperCase())
          .join(', ');
        console.log(`${methods.padEnd(6)} ${path}`);
      }
    });
  } else {
    console.warn('⚠️ Could not find Express router stack');
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 📂 Serve static files from /uploads
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/files/',   // Now using /files instead of /uploads
  });

  // Add request logging
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    console.log('Origin:', req.headers.origin);
    if (req.method === 'OPTIONS') {
      console.log('Access-Control-Request-Method:', req.headers['access-control-request-method']);
      console.log('Access-Control-Request-Headers:', req.headers['access-control-request-headers']);
    }
    next();
  });

  app.use('/payments/webhook', bodyParser.raw({ type: '*/*' })); // raw for Paystack signature

  // ✅ FIXED CORS CONFIGURATION
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Origin',
      'X-Requested-With',
      'Access-Control-Request-Headers',
      'Access-Control-Request-Method'
    ],
    exposedHeaders: ['Content-Disposition'],
    credentials: true,
  });

  logRoutes(app);

  const config = new DocumentBuilder()
    .setTitle('KrossCheck CBT API')
    .setDescription('API documentation for KrossCheck CBT backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  app.use('/payments/webhook', bodyParser.raw({ type: 'application/json' }));

  const port = process.env.PORT || 5000;
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 Server running at http://localhost:${port}`);
  console.log(`📂 Serving uploads at http://localhost:${port}/files/`); // Updated to /files
}
bootstrap();