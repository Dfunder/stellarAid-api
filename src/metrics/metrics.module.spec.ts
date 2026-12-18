import { NotFoundException } from '@nestjs/common';
import type { AddressInfo } from 'node:net';
import {
  MetricsController,
  MetricsService,
  isMetricsEnabled,
  startMetricsServer,
} from './metrics.module';

describe('isMetricsEnabled', () => {
  it('honours an explicit METRICS_ENABLED', () => {
    expect(
      isMetricsEnabled({ METRICS_ENABLED: 'true', NODE_ENV: 'production' }),
    ).toBe(true);
    expect(
      isMetricsEnabled({ METRICS_ENABLED: 'false', NODE_ENV: 'development' }),
    ).toBe(false);
  });

  it('defaults to on, except in production', () => {
    expect(isMetricsEnabled({ NODE_ENV: 'development' })).toBe(true);
    expect(isMetricsEnabled({ NODE_ENV: 'production' })).toBe(false);
  });
});

describe('MetricsService', () => {
  it('renders process gauges and counters in Prometheus text format', () => {
    const metrics = new MetricsService();
    metrics.inc('http_requests_total');
    metrics.inc('http_requests_total', 2);

    const body = metrics.render();
    expect(body).toMatch(/^# TYPE process_uptime_seconds gauge$/m);
    expect(body).toMatch(/^process_resident_memory_bytes \d+$/m);
    expect(body).toMatch(
      /^# TYPE http_requests_total counter\nhttp_requests_total 3$/m,
    );
    expect(body.endsWith('\n')).toBe(true);
  });
});

describe('MetricsController', () => {
  const original = process.env.METRICS_ENABLED;
  afterEach(() => {
    if (original === undefined) delete process.env.METRICS_ENABLED;
    else process.env.METRICS_ENABLED = original;
  });

  it('returns metrics when enabled', () => {
    process.env.METRICS_ENABLED = 'true';
    expect(new MetricsController(new MetricsService()).get()).toContain(
      'process_uptime_seconds',
    );
  });

  it('returns 404 when disabled', () => {
    process.env.METRICS_ENABLED = 'false';
    expect(() => new MetricsController(new MetricsService()).get()).toThrow(
      NotFoundException,
    );
  });
});

describe('startMetricsServer', () => {
  it('serves GET /metrics and 404s anything else', async () => {
    const server = await startMetricsServer(new MetricsService(), 0);
    const { port } = server.address() as AddressInfo;
    try {
      const ok = await fetch(`http://127.0.0.1:${port}/metrics`);
      expect(ok.status).toBe(200);
      expect(ok.headers.get('content-type')).toContain(
        'text/plain; version=0.0.4',
      );
      expect(await ok.text()).toContain('process_uptime_seconds');

      const missing = await fetch(`http://127.0.0.1:${port}/other`);
      expect(missing.status).toBe(404);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
