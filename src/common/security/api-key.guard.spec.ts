import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ApiKeyGuard } from './request-protection';

function contextFor(headers: Record<string, string>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  } as unknown as ExecutionContext;
}

describe('ApiKeyGuard', () => {
  const original = process.env.API_KEY;
  const guard = new ApiKeyGuard();

  beforeEach(() => {
    process.env.API_KEY = 'test-key';
  });

  afterAll(() => {
    if (original === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = original;
  });

  it('allows the configured key', () => {
    expect(guard.canActivate(contextFor({ 'x-api-key': 'test-key' }))).toBe(
      true,
    );
  });

  it('rejects a missing key', () => {
    expect(() => guard.canActivate(contextFor({}))).toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a wrong key', () => {
    expect(() =>
      guard.canActivate(contextFor({ 'x-api-key': 'nope' })),
    ).toThrow(UnauthorizedException);
  });

  it('fails closed when API_KEY is not configured', () => {
    delete process.env.API_KEY;

    expect(() => guard.canActivate(contextFor({}))).toThrow(
      UnauthorizedException,
    );
    expect(() =>
      guard.canActivate(contextFor({ 'x-api-key': 'test-key' })),
    ).toThrow(UnauthorizedException);
  });
});
