import { Controller, Get, Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

function readPackageMetadata(): { name: string; version: string } {
  try {
    const raw = readFileSync(join(process.cwd(), 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { name?: unknown; version?: unknown };
    return {
      name: typeof parsed.name === 'string' && parsed.name.length > 0 ? parsed.name : 'stellarAid-api',
      version:
        typeof parsed.version === 'string' && parsed.version.length > 0
          ? parsed.version
          : '0.0.1',
    };
  } catch {
    return { name: 'stellarAid-api', version: '0.0.1' };
  }
}

const PACKAGE_METADATA = readPackageMetadata();

/** #1094: log method, URL, status and duration. No headers/bodies, so no sensitive data. */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    res.on('finish', () => {
      // The query string is dropped because it can carry tokens.
      const path = req.originalUrl.split('?', 1)[0];
      const header = req.headers['x-request-id'];
      // Client-supplied, so keep only safe characters.
      const requestId =
        typeof header === 'string'
          ? header.replace(/[^\w.:-]/g, '').slice(0, 128)
          : '';
      this.logger.log(
        `${req.method} ${path} ${res.statusCode} ${Date.now() - start}ms` +
          (requestId ? ` requestId=${requestId}` : ''),
      );
    });
    next();
  }
}

/** #1096: GET /version -> package metadata as source of truth. */
@Controller('version')
export class VersionController {
  @Get()
  getVersion() {
    return {
      name: PACKAGE_METADATA.name,
      version: PACKAGE_METADATA.version,
      environment: process.env.NODE_ENV ?? 'development',
    };
  }
}

/**
 * #1095: optional Swagger UI at /docs. Requires `@nestjs/swagger` to be installed;
 * skipped (with a warning) if it is missing. Call from main.ts: setupSwagger(app).
 */
export function setupSwagger(app: INestApplication): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unsafe-assignment
    const { DocumentBuilder, SwaggerModule } = require('@nestjs/swagger');
    const config = new DocumentBuilder()
      .setTitle('StellarAid API')
      .setVersion(PACKAGE_METADATA.version)
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  } catch {
    new Logger('Swagger').warn('@nestjs/swagger not installed; API docs disabled');
  }
}
