import { ApiOkResponse } from '@nestjs/swagger';
import { Controller, Get, Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { getAppIdentity } from '../../config/app-identity';
import { ApiStandardErrors } from '../swagger/api-error-responses';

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
@ApiStandardErrors()
@Controller('version')
export class VersionController {
  @Get()
  @ApiOkResponse({
    schema: {
      type: 'object',
      example: {
        name: 'stellarAid-api',
        version: '0.0.1',
        environment: 'development',
      },
    },
  })
  getVersion() {
    return getAppIdentity();
  }
}
