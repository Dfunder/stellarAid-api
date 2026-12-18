import {
  Controller,
  Get,
  Header,
  Injectable,
  MiddlewareConsumer,
  Module,
  NestMiddleware,
  NestModule,
  NotFoundException,
  RequestMethod,
} from '@nestjs/common';
import { createServer, type Server } from 'node:http';
import type { NextFunction, Request, Response } from 'express';

export const METRICS_CONTENT_TYPE = 'text/plain; version=0.0.4; charset=utf-8';

/**
 * METRICS_ENABLED=true|false wins; when unset, metrics are on except in production
 * (same default as Swagger), so process details are not exposed publicly by accident.
 */
export function isMetricsEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (env.METRICS_ENABLED !== undefined) return env.METRICS_ENABLED === 'true';
  return env.NODE_ENV !== 'production';
}

/** #1109: minimal Prometheus-compatible text metrics (no external dependency). */
@Injectable()
export class MetricsService {
  private readonly counters = new Map<string, number>();
  private readonly startedAt = Date.now();

  inc(name: string, by = 1): void {
    this.counters.set(name, (this.counters.get(name) ?? 0) + by);
  }

  render(): string {
    const lines = [
      '# TYPE process_uptime_seconds gauge',
      `process_uptime_seconds ${Math.floor((Date.now() - this.startedAt) / 1000)}`,
      '# TYPE process_resident_memory_bytes gauge',
      `process_resident_memory_bytes ${process.memoryUsage().rss}`,
      '# TYPE nodejs_heap_used_bytes gauge',
      `nodejs_heap_used_bytes ${process.memoryUsage().heapUsed}`,
    ];
    for (const [name, value] of this.counters) {
      lines.push(`# TYPE ${name} counter`, `${name} ${value}`);
    }
    return lines.join('\n') + '\n';
  }
}

/** Counts finished HTTP responses, overall and by status class (2xx, 4xx, ...). */
@Injectable()
export class HttpMetricsMiddleware implements NestMiddleware {
  constructor(private readonly metrics: MetricsService) {}

  use(_req: Request, res: Response, next: NextFunction): void {
    res.on('finish', () => {
      this.metrics.inc('http_requests_total');
      this.metrics.inc(
        `http_responses_${Math.floor(res.statusCode / 100)}xx_total`,
      );
    });
    next();
  }
}

/** GET /api/v1/metrics. Returns 404 when metrics are disabled (see isMetricsEnabled). */
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  @Header('Content-Type', METRICS_CONTENT_TYPE)
  get(): string {
    if (!isMetricsEnabled()) throw new NotFoundException();
    return this.metrics.render();
  }
}

/**
 * Serves GET /metrics on a dedicated port (METRICS_PORT), so scrapes can stay on an
 * internal network and bypass the public API's middleware and rate limiting.
 */
export function startMetricsServer(
  metrics: MetricsService,
  port: number,
): Promise<Server> {
  const server = createServer((req, res) => {
    const path = (req.url ?? '').split('?', 1)[0];
    if (req.method === 'GET' && path === '/metrics') {
      res.writeHead(200, { 'Content-Type': METRICS_CONTENT_TYPE });
      res.end(metrics.render());
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found\n');
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve(server);
    });
  });
}

@Module({
  controllers: [MetricsController],
  providers: [MetricsService, HttpMetricsMiddleware],
  exports: [MetricsService],
})
export class MetricsModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(HttpMetricsMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL });
  }
}
