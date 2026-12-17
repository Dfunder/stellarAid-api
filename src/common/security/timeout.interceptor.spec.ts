import {
  CallHandler,
  ExecutionContext,
  RequestTimeoutException,
} from '@nestjs/common';
import { firstValueFrom, NEVER, of, throwError } from 'rxjs';
import { TimeoutInterceptor } from './request-protection';

const context = {} as ExecutionContext;

describe('TimeoutInterceptor', () => {
  const original = process.env.REQUEST_TIMEOUT_MS;

  afterEach(() => {
    if (original === undefined) delete process.env.REQUEST_TIMEOUT_MS;
    else process.env.REQUEST_TIMEOUT_MS = original;
  });

  it('turns a slow handler into a 408', async () => {
    process.env.REQUEST_TIMEOUT_MS = '10';
    const next: CallHandler = { handle: () => NEVER };

    await expect(
      firstValueFrom(new TimeoutInterceptor().intercept(context, next)),
    ).rejects.toBeInstanceOf(RequestTimeoutException);
  });

  it('passes a fast response through', async () => {
    const next: CallHandler = { handle: () => of('ok') };

    await expect(
      firstValueFrom(new TimeoutInterceptor().intercept(context, next)),
    ).resolves.toBe('ok');
  });

  it('passes a non-timeout error through unchanged', async () => {
    const error = new Error('boom');
    const next: CallHandler = { handle: () => throwError(() => error) };

    await expect(
      firstValueFrom(new TimeoutInterceptor().intercept(context, next)),
    ).rejects.toBe(error);
  });
});
