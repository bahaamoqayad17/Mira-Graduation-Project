import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { json, static as expressStatic, urlencoded } from 'express';
import type { Request, Response } from 'express';
import * as path from 'path';
import helmet from 'helmet';
import compression from 'compression';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3000;
  const nodeEnv = configService.get<string>('NODE_ENV') || 'development';

  // Use Pino logger
  app.useLogger(app.get(Logger));

  // Security: Helmet for HTTP headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          fontSrc: ["'self'", 'https:', 'data:'],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
          imgSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'", 'https://js.stripe.com'],
          scriptSrcAttr: ["'none'"],
          styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
          connectSrc: ["'self'", 'https://api.stripe.com'],
          frameSrc: ["'self'", 'https://js.stripe.com', 'https://hooks.stripe.com'],
          upgradeInsecureRequests: [],
        },
      },
    }),
  );

  // Compression middleware
  app.use(compression());

  // Enable CORS
  app.enableCors({
    // origin: configService.get<string>('CORS_ORIGIN') || '*',
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // Body parser configuration (built-in with Express)
  // Increase JSON payload limit
  const preserveRawBody = (
    req: Request & { rawBody?: Buffer },
    _res: Response,
    buffer: Buffer,
  ) => {
    if (buffer?.length) {
      req.rawBody = Buffer.from(buffer);
    }
  };

  app.use(
    json({
      limit: '10mb',
      verify: preserveRawBody,
    }),
  );
  app.use(
    urlencoded({
      extended: true,
      limit: '10mb',
      verify: preserveRawBody,
    }),
  );
  app.use('/uploads', expressStatic(path.join(process.cwd(), 'uploads')));

  // Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global prefix
  app.setGlobalPrefix('api');

  // Enable API Versioning
  // URI Versioning: /api/v1/users, /api/v2/users
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1', // Default to v1 if no version specified
  });

  // Alternative versioning strategies (commented out):
  // Header Versioning: X-API-Version header
  // app.enableVersioning({
  //   type: VersioningType.HEADER,
  //   header: 'X-API-Version',
  // });
  //
  // Media Type Versioning: Accept: application/json;v=2
  // app.enableVersioning({
  //   type: VersioningType.MEDIA_TYPE,
  //   key: 'v=',
  // });

  // Swagger API Documentation (only in development)
  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Backend API')
      .setDescription('API documentation for Backend Test')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('api')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    // Optional: Setup versioned Swagger docs
    // SwaggerModule.setup('api/docs/v1', app, document, {
    //   customSiteTitle: 'API v1 Documentation',
    // });
  }

  // Graceful shutdown
  app.enableShutdownHooks();

  await app.listen(port);
  const logger = app.get(Logger);
  logger.log(`Application is running on: http://localhost:${port}`);
  if (nodeEnv !== 'production') {
    logger.log(`Swagger docs available at: http://localhost:${port}/api/docs`);
  }
}

bootstrap();
