import { GatewayTimeoutException } from '@nestjs/common';

export const DEFAULT_FETCH_TIMEOUT_MS = 10_000;

/** `fetch` that aborts after `timeoutMs` instead of hanging forever. */
export function fetchWithTimeout(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS,
): Promise<Response> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal =
    init.signal == null ? timeout : AbortSignal.any([init.signal, timeout]);
  return fetch(input, { ...init, signal });
}

/** Raised when an outbound call runs out of time; surfaces as a 504. */
export class FetchTimeoutError extends GatewayTimeoutException {
  constructor(readonly timeoutMs: number) {
    super(`Upstream request timed out after ${timeoutMs}ms`);
  }
}

/**
 * Like `fetchWithTimeout`, but reports a timeout as `FetchTimeoutError`.
 * Caller aborts and network errors are rethrown unchanged.
 */
export async function fetchOrThrowTimeout(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS,
): Promise<Response> {
  try {
    return await fetchWithTimeout(input, init, timeoutMs);
  } catch (error) {
    const timedOut =
      (error as { name?: unknown } | null)?.name === 'TimeoutError' &&
      !init.signal?.aborted;
    if (timedOut) throw new FetchTimeoutError(timeoutMs);
    throw error;
  }
}
