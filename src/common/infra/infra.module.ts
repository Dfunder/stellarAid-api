import {
  Controller,
  Get,
  Injectable,
  MiddlewareConsumer,
  Module,
  NestMiddleware,
  NestModule,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { validateEnvironment } from '../../config/environment';
import { healthSchema } from './health.schema';
import { randomUUID } from 'crypto';
import type {
  NextFunction,
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import { RequestLoggerMiddleware } from '../http/app-http.extras';
import { getAppIdentity } from '../../config/app-identity';

/** #1108: propagate or generate X-Request-Id and echo it on the response. */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: ExpressRequest, res: ExpressResponse, next: NextFunction): void {
    const incoming = req.headers['x-request-id'];
    const id =
      typeof incoming === 'string' && incoming ? incoming : randomUUID();
    req.headers['x-request-id'] = id;
    res.setHeader('X-Request-Id', id);
    next();
  }
}

/** #1107: liveness vs readiness. Readiness can later add DB/Redis checks. */
@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get('live')
  @ApiOkResponse({
    schema: {
      type: 'object',
      example: {
        status: 'ok',
        service: 'stellarAid-api',
        version: '0.0.1',
        timestamp: '2026-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiOperation({ summary: 'Liveness probe' })
  @ApiOkResponse({ schema: healthSchema() })
  live() {
    const identity = getAppIdentity();
    return {
      status: 'ok',
      service: identity.name,
      version: identity.version,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @ApiOkResponse({
    schema: {
      type: 'object',
      example: {
        status: 'ok',
        service: 'stellarAid-api',
        version: '0.0.1',
        timestamp: '2026-01-01T00:00:00.000Z',
        checks: { database: 'not-configured', redis: 'not-configured' },
      },
    },
  })
  @ApiOperation({ summary: 'Readiness probe' })
  @ApiOkResponse({ schema: healthSchema(['database', 'redis']) })
  ready() {
    const identity = getAppIdentity();
    return {
      status: 'ok',
      service: identity.name,
      version: identity.version,
      timestamp: new Date().toISOString(),
      checks: {
        database: 'not-configured',
        redis: 'not-configured',
      },
    };
  }
}

/** #1106: Redis config from the validated environment (no client yet). */
@Injectable()
export class RedisConfigService {
  readonly url: string;
  readonly enabled: boolean;

  constructor() {
    const env = validateEnvironment();
    this.url = env.REDIS_URL ?? 'redis://localhost:6379';
    this.enabled = env.REDIS_ENABLED === 'true';
  }
}

@Module({
  controllers: [HealthController],
  providers: [RedisConfigService],
  exports: [RedisConfigService],
})
export class InfraModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware, RequestLoggerMiddleware).forRoutes('*');
  }
}
