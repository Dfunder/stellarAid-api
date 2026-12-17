import { ExecutionContext, HttpException } from '@nestjs/common';
import { RateLimit } from './rate-limit.decorator';
import { RateLimitGuard } from './request-protection';

class Routes {
  @RateLimit({ max: 1, windowMs: 60_000 })
  strict() {}

  open() {}
}

function contextFor(handler: () => void): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => Routes,
    switchToHttp: () => ({ getRequest: () => ({ ip: '1.1.1.1' }) }),
  } as unknown as ExecutionContext;
}

describe('RateLimitGuard per-route overrides', () => {
  const original = process.env.RATE_LIMIT_MAX;

  beforeEach(() => {
    process.env.RATE_LIMIT_MAX = '3';
  });

  afterAll(() => {
    if (original === undefined) delete process.env.RATE_LIMIT_MAX;
    else process.env.RATE_LIMIT_MAX = original;
  });

  it('applies the route limit', () => {
    const guard = new RateLimitGuard();
    const context = contextFor(Routes.prototype.strict);

    expect(guard.canActivate(context)).toBe(true);
    expect(() => guard.canActivate(context)).toThrow(HttpException);
  });

  it('keeps the env default, in a separate bucket, elsewhere', () => {
    const guard = new RateLimitGuard();
    guard.canActivate(contextFor(Routes.prototype.strict));
    const context = contextFor(Routes.prototype.open);

    for (let i = 0; i < 3; i += 1) {
      expect(guard.canActivate(context)).toBe(true);
    }
    expect(() => guard.canActivate(context)).toThrow(HttpException);
  });
});
