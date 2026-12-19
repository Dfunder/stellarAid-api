import type { Request, Response } from 'express';
import { RequestIdMiddleware } from './infra.module';

function run(incoming?: string) {
  const headers: Record<string, string | undefined> = {
    'x-request-id': incoming,
  };
  const setHeader = jest.fn();
  const next = jest.fn();
  new RequestIdMiddleware().use(
    { headers } as unknown as Request,
    { setHeader } as unknown as Response,
    next,
  );
  return { id: headers['x-request-id'], setHeader, next };
}

describe('RequestIdMiddleware', () => {
  it('reuses an incoming id and echoes it', () => {
    const { id, setHeader, next } = run('abc-123');

    expect(id).toBe('abc-123');
    expect(setHeader).toHaveBeenCalledWith('X-Request-Id', 'abc-123');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, ''])('generates a UUID for %p', (incoming) => {
    const { id, setHeader } = run(incoming);

    expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    expect(setHeader).toHaveBeenCalledWith('X-Request-Id', id);
  });
});
