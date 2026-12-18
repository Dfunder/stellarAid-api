import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { RateLimitGuard } from './request-protection';

interface FakeRequest {
  ip?: string;
  path?: string;
  socket?: { remoteAddress?: string };
}

function contextFor(request: FakeRequest): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

const ipContext = (ip: string) =>
  contextFor({ ip, socket: { remoteAddress: ip } });

function expectTooManyRequests(guard: RateLimitGuard, ctx: ExecutionContext) {
  try {
    guard.canActivate(ctx);
  } catch (err) {
    expect(err).toBeInstanceOf(HttpException);
    expect((err as HttpException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
    return;
  }
  throw new Error('Expected the request to be rate limited');
}

describe('RateLimitGuard', () => {
  const originalMax = process.env.RATE_LIMIT_MAX;
  const originalWindow = process.env.RATE_LIMIT_WINDOW_MS;
  const MAX = 3;
  const WINDOW_MS = 1_000;

  beforeEach(() => {
    jest.useFakeTimers({ now: 1_000_000 });
    process.env.RATE_LIMIT_MAX = String(MAX);
    process.env.RATE_LIMIT_WINDOW_MS = String(WINDOW_MS);
  });

  afterEach(() => {
    jest.useRealTimers();
    if (originalMax === undefined) delete process.env.RATE_LIMIT_MAX;
    else process.env.RATE_LIMIT_MAX = originalMax;
    if (originalWindow === undefined) delete process.env.RATE_LIMIT_WINDOW_MS;
    else process.env.RATE_LIMIT_WINDOW_MS = originalWindow;
  });

  it('allows requests under the limit', () => {
    const guard = new RateLimitGuard();
    const ctx = ipContext('1.2.3.4');

    for (let i = 0; i < MAX - 1; i += 1) {
      expect(guard.canActivate(ctx)).toBe(true);
    }
  });

  it('allows exactly max requests (at the limit)', () => {
    const guard = new RateLimitGuard();
    const ctx = ipContext('1.2.3.4');

    for (let i = 0; i < MAX; i += 1) {
      expect(guard.canActivate(ctx)).toBe(true);
    }
  });

  it('rejects the request over the limit with 429, and keeps rejecting', () => {
    const guard = new RateLimitGuard();
    const ctx = ipContext('1.2.3.4');
    for (let i = 0; i < MAX; i += 1) guard.canActivate(ctx);

    expectTooManyRequests(guard, ctx);
    jest.advanceTimersByTime(WINDOW_MS - 1);
    expectTooManyRequests(guard, ctx);
  });

  it('resets the window exactly when it expires', () => {
    const guard = new RateLimitGuard();
    const ctx = ipContext('1.2.3.4');
    for (let i = 0; i < MAX; i += 1) guard.canActivate(ctx);
    expectTooManyRequests(guard, ctx);

    jest.advanceTimersByTime(WINDOW_MS);

    // A fresh window grants the full quota again.
    for (let i = 0; i < MAX; i += 1) {
      expect(guard.canActivate(ctx)).toBe(true);
    }
    expectTooManyRequests(guard, ctx);
  });

  it('measures the window from the first request, not the latest', () => {
    const guard = new RateLimitGuard();
    const ctx = ipContext('1.2.3.4');

    guard.canActivate(ctx);
    jest.advanceTimersByTime(WINDOW_MS - 10);
    guard.canActivate(ctx);
    guard.canActivate(ctx);
    expectTooManyRequests(guard, ctx);

    jest.advanceTimersByTime(10);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('tracks each client IP separately', () => {
    const guard = new RateLimitGuard();
    const a = ipContext('1.1.1.1');
    for (let i = 0; i < MAX; i += 1) guard.canActivate(a);
    expectTooManyRequests(guard, a);

    expect(guard.canActivate(ipContext('2.2.2.2'))).toBe(true);
  });

  it('falls back to the socket address, then a shared "unknown" bucket', () => {
    const guard = new RateLimitGuard();
    const socketOnly = contextFor({ socket: { remoteAddress: ' 9.9.9.9 ' } });
    for (let i = 0; i < MAX; i += 1) guard.canActivate(socketOnly);
    expectTooManyRequests(guard, ipContext('9.9.9.9'));

    const anonymous = contextFor({ ip: '  ' });
    for (let i = 0; i < MAX; i += 1) guard.canActivate(anonymous);
    expectTooManyRequests(guard, contextFor({}));
  });

  it('never throttles health probes', () => {
    const guard = new RateLimitGuard();
    const probe = contextFor({ ip: '1.2.3.4', path: '/api/v1/health/live' });

    for (let i = 0; i < MAX * 3; i += 1) {
      expect(guard.canActivate(probe)).toBe(true);
    }
    // Probes do not consume the client's quota either.
    expect(guard.canActivate(ipContext('1.2.3.4'))).toBe(true);
  });

  it('uses defaults of 100 requests per 60s when env is unset', () => {
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.RATE_LIMIT_WINDOW_MS;
    const guard = new RateLimitGuard();
    const ctx = ipContext('1.2.3.4');

    for (let i = 0; i < 100; i += 1) guard.canActivate(ctx);
    expectTooManyRequests(guard, ctx);
    jest.advanceTimersByTime(59_999);
    expectTooManyRequests(guard, ctx);
    jest.advanceTimersByTime(1);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('evicts expired entries during sweep', () => {
    const guard = new RateLimitGuard();
    const hits = (guard as unknown as { hits: Map<string, unknown> }).hits;

    guard.canActivate(ipContext('10.0.0.1'));
    expect(hits.size).toBe(1);

    jest.advanceTimersByTime(WINDOW_MS * 2);
    guard.canActivate(ipContext('10.0.0.2'));

    expect(hits.has('10.0.0.1')).toBe(false);
    expect(hits.has('10.0.0.2')).toBe(true);
  });
});
