import {
  CallHandler, CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, Logger,
  NestInterceptor, RequestTimeoutException, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { createHash, timingSafeEqual } from 'node:crypto';
import { RATE_LIMIT_KEY, type RateLimitOptions } from './rate-limit.decorator';
import { Observable, TimeoutError, catchError, throwError, timeout } from 'rxjs';

export const DEFAULT_REQUEST_TIMEOUT_MS = 30000;

/** #1349: only finite, positive values are honored; anything else falls back with a warning. */
export function resolveRequestTimeoutMs(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return DEFAULT_REQUEST_TIMEOUT_MS;
  const ms = Number(raw);
  if (Number.isFinite(ms) && ms > 0) return ms;
  new Logger('TimeoutInterceptor').warn(
    `Invalid REQUEST_TIMEOUT_MS "${raw}", using ${DEFAULT_REQUEST_TIMEOUT_MS}ms.`,
  );
  return DEFAULT_REQUEST_TIMEOUT_MS;
}

/** #1100: fail requests that exceed REQUEST_TIMEOUT_MS (default 30s). Register via APP_INTERCEPTOR. */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(_ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ms = resolveRequestTimeoutMs(process.env.REQUEST_TIMEOUT_MS);
    return next.handle().pipe(
      timeout(ms),
      catchError((err) =>
        throwError(() => (err instanceof TimeoutError ? new RequestTimeoutException('Request timed out') : err)),
      ),
    );
  }
}

/**
 * #1101: opt-in guard for internal endpoints. Expects header `x-api-key` equal to the
 * API_KEY env var and fails closed when API_KEY is unset.
 *
 * Usage (see src/modules/admin/internal-status.controller.ts for the reference route):
 *
 *   @ApiSecurity('api-key')
 *   @UseGuards(ApiKeyGuard)
 *   @Controller('internal')
 *   export class InternalThingsController { ... }
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const expected = process.env.API_KEY;
    const given = ctx.switchToHttp().getRequest().headers?.['x-api-key'];
    if (!expected || typeof given !== 'string' || !safeEqual(given, expected)) {
      throw new UnauthorizedException('Invalid or missing API key');
    }
    return true;
  }
}

/** Constant-time comparison so response timing does not leak the key. */
function safeEqual(a: string, b: string): boolean {
  const left = createHash('sha256').update(a).digest();
  const right = createHash('sha256').update(b).digest();
  return timingSafeEqual(left, right);
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/** #1102: tiny in-memory rate limiter (RATE_LIMIT_MAX per RATE_LIMIT_WINDOW_MS per IP). */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, RateLimitEntry>();
  private lastSweepAt = 0;

  constructor(private readonly reflector: Reflector = new Reflector()) {}

  canActivate(ctx: ExecutionContext): boolean {
    const handler = ctx.getHandler?.();
    const controller = ctx.getClass?.();
    const override =
      handler && controller
        ? this.reflector.getAllAndOverride<RateLimitOptions | undefined>(
            RATE_LIMIT_KEY,
            [handler, controller],
          )
        : undefined;
    const max = override?.max ?? (Number(process.env.RATE_LIMIT_MAX) || 100);
    const windowMs =
      override?.windowMs ??
      (Number(process.env.RATE_LIMIT_WINDOW_MS) || 60000);
    const request = ctx.switchToHttp().getRequest();
    // Orchestrator probes must not be throttled.
    if (typeof request.path === 'string' && request.path.includes('/health/')) {
      return true;
    }
    const ip = this.getClientIp(request);
    // Overridden routes are counted separately from the shared default bucket.
    const key = override ? `${ip} ${controller.name}.${handler.name}` : ip;
    const now = Date.now();

    this.sweep(now, windowMs);

    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (entry.count >= max) {
      throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    }

    entry.count += 1;
    return true;
  }

  private getClientIp(request: { ip?: string; socket?: { remoteAddress?: string } }): string {
    const ip = typeof request.ip === 'string' && request.ip.trim().length > 0
      ? request.ip.trim()
      : request.socket?.remoteAddress?.trim();
    return ip && ip.length > 0 ? ip : 'unknown';
  }

  private sweep(now: number, windowMs: number): void {
    if (this.hits.size === 0) return;
    if (now - this.lastSweepAt < windowMs && this.hits.size < 10000) return;

    for (const [key, entry] of this.hits.entries()) {
      if (entry.resetAt <= now) this.hits.delete(key);
    }
    this.lastSweepAt = now;
  }
}
