import type { Request, Response } from 'express';

export function getRequestId(
  request: Request,
  response: Response,
): string | undefined {
  const incoming = request.headers?.['x-request-id'];
  if (typeof incoming === 'string' && incoming.length > 0) return incoming;

  if (typeof response.getHeader === 'function') {
    const outgoing = response.getHeader('X-Request-Id');
    if (typeof outgoing === 'string' && outgoing.length > 0) return outgoing;
  }

  return undefined;
}
