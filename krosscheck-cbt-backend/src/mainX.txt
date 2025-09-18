import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import { INestApplication } from '@nestjs/common';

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
  const app = await NestFactory.create(AppModule);
  logRoutes(app); // 👈 log all routes here


  app.enableCors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('KrossCheck CBT API')
    .setDescription('API documentation for KrossCheck CBT backend')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 5000;
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 Server running at http://localhost:${port}`);
}
bootstrap();
