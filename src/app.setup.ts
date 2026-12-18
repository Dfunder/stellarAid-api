import { INestApplication, HttpStatus, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { apiVersionHeader } from './common/http/api-version-headers';
import { BodyParserExceptionFilter } from './common/filters/body-parser-exception.filter';
import { ERROR_CODES } from './common/filters/error-code';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { configureBodyParser } from './common/http/body-parser';
import { configureSecurityHeaders } from './common/security/security-headers';
import { CORS_POLICY } from './config/cors';
import { validateEnvironment, type Environment } from './config/environment';

function mediaType(value: string | undefined): string {
  return (value?.split(';', 1)[0] ?? '').trim().toLowerCase();
}

function acceptsJson(value: string | undefined): boolean {
  if (!value) return true;
  return value.split(',').some((entry) => {
    const candidate = mediaType(entry);
    return (
      candidate === '*/*' ||
      candidate === 'application/json' ||
      candidate.endsWith('+json')
    );
  });
}

function configureCors(app: INestApplication, env: Environment): void {
  app.enableCors({
    ...CORS_POLICY,
    origin: env.CORS_ORIGIN.length > 0 ? env.CORS_ORIGIN : false,
  });
}

function configureTrustProxy(app: INestApplication): void {
  const { TRUST_PROXY } = validateEnvironment();
  if (TRUST_PROXY === undefined || TRUST_PROXY === 'false') return;

  const instance = app.getHttpAdapter().getInstance() as {
    set?: (setting: string, value: unknown) => unknown;
  };
  // "true" trusts exactly one hop rather than every X-Forwarded-For entry.
  instance.set?.('trust proxy', TRUST_PROXY === 'true' ? 1 : TRUST_PROXY);
}

export function configureApp(
  app: INestApplication,
  env: Environment = validateEnvironment(),
): INestApplication {
  configureCors(app, env);
  configureTrustProxy(app);
  app.use(apiVersionHeader);
  configureSecurityHeaders(app);
  configureBodyParser(app);
  app.use((request: Request, response: Response, next: NextFunction) => {
    const path = request.path ?? request.url;

    if (!path.startsWith('/api/v1') || path.startsWith('/api/v1/docs')) {
      next();
      return;
    }

    response.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (!acceptsJson(request.headers.accept)) {
      response.status(HttpStatus.NOT_ACCEPTABLE).json({
        statusCode: HttpStatus.NOT_ACCEPTABLE,
        code: ERROR_CODES.NOT_ACCEPTABLE,
        message:
          'Requested representation is not available. Use application/json.',
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
      const contentLength = request.headers['content-length'];
      const hasContentLength =
        typeof contentLength === 'string' && contentLength.trim() !== '';
      const declaredLength = hasContentLength
        ? Number(contentLength)
        : undefined;
      const hasBodyByLength = Number.isFinite(declaredLength)
        ? (declaredLength as number) > 0
        : false;
      const hasTransferEncoding =
        request.headers['transfer-encoding'] !== undefined;
      const hasContentType =
        typeof request.headers['content-type'] === 'string' &&
        request.headers['content-type'].trim().length > 0;

      // Enforce JSON content type for mutation requests that carry a body or declare a body.
      // Chunked requests without content-length are treated as having a body.
      // Requests with no content-type and no declared body are allowed for empty-body mutations.
      if (hasBodyByLength || hasTransferEncoding || hasContentType) {
        const contentType = mediaType(request.headers['content-type']);
        const isJson =
          contentType === 'application/json' || contentType.endsWith('+json');
        if (!isJson) {
          response.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).json({
            statusCode: HttpStatus.UNSUPPORTED_MEDIA_TYPE,
            code: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
            message:
              'Unsupported Content-Type. Request bodies must use application/json.',
            path: request.url,
            timestamp: new Date().toISOString(),
          });
          return;
        }
      }
    }

    next();
  });

  app.useGlobalFilters(new BodyParserExceptionFilter());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api/v1');

  const swaggerEnabled = env.SWAGGER_ENABLED
    ? env.SWAGGER_ENABLED === 'true'
    : env.NODE_ENV !== 'production';
  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('StellarAid API')
      .setDescription('StellarAid backend API')
      .setVersion('1.0')
      .addBearerAuth()
      .addApiKey({ type: 'apiKey', in: 'header', name: 'x-api-key' }, 'api-key')
      .build();
    const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, swaggerDocument, {
      useGlobalPrefix: true,
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  return app;
}
