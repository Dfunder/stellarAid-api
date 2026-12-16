import { ExecutionContext, HttpException } from '@nestjs/common';
import { RateLimitGuard } from './request-protection';

function contextFor(ip: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ ip, socket: { remoteAddress: ip } }),
    }),
  } as unknown as ExecutionContext;
}

describe('RateLimitGuard', () => {
  const originalMax = process.env.RATE_LIMIT_MAX;
  const originalWindow = process.env.RATE_LIMIT_WINDOW_MS;

  afterEach(() => {
    process.env.RATE_LIMIT_MAX = originalMax;
    process.env.RATE_LIMIT_WINDOW_MS = originalWindow;
    jest.restoreAllMocks();
  });

  it('allows requests within limit and blocks after max', () => {
    process.env.RATE_LIMIT_MAX = '2';
    process.env.RATE_LIMIT_WINDOW_MS = '60000';
    const guard = new RateLimitGuard();
    const ctx = contextFor('1.2.3.4');

    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(() => guard.canActivate(ctx)).toThrow(HttpException);
  });

  it('resets window after expiry', () => {
    process.env.RATE_LIMIT_MAX = '1';
    process.env.RATE_LIMIT_WINDOW_MS = '1000';
    const guard = new RateLimitGuard();
    const ctx = contextFor('5.6.7.8');
    let now = 1_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);

    expect(guard.canActivate(ctx)).toBe(true);
    expect(() => guard.canActivate(ctx)).toThrow(HttpException);

    now = 2_500; // past resetAt
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('evicts expired entries during sweep', () => {
    process.env.RATE_LIMIT_MAX = '10';
    process.env.RATE_LIMIT_WINDOW_MS = '1000';
    const guard = new RateLimitGuard();
    let now = 1_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);

    expect(guard.canActivate(contextFor('10.0.0.1'))).toBe(true);
    expect((guard as any).hits.size).toBe(1);

    now = 3_500; // expired
    expect(guard.canActivate(contextFor('10.0.0.2'))).toBe(true);

    // expired key should be swept
    const hits = (guard as any).hits as Map<string, unknown>;
    expect(hits.has('10.0.0.1')).toBe(false);
    expect(hits.has('10.0.0.2')).toBe(true);
  });
});
