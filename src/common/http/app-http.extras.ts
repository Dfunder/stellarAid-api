import { Controller, Get, Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { getAppIdentity } from '../../config/app-identity';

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
    return getAppIdentity();
    return {
      name: PACKAGE_METADATA.name,
      version: PACKAGE_METADATA.version,
      environment: process.env.NODE_ENV ?? 'development',
    };
  }
}
