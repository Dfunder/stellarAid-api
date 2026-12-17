import { Controller, Get, Injectable, Logger, NestMiddleware } from '@nestjs/common';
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
      this.logger.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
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
