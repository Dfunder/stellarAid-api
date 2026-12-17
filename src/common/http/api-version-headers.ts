import type { NextFunction, Request, Response } from 'express';

export const API_VERSION = '1';

export interface DeprecationInfo {
  /** When the route or API became deprecated. */
  deprecatedAt: Date;
  /** Planned removal date. */
  sunset?: Date;
  /** Path of the replacement, e.g. `/api/v2/example`. */
  successor?: string;
}

export function setDeprecationHeaders(
  response: Response,
  info: DeprecationInfo,
): void {
  // RFC 9745: a structured-field date, in seconds.
  response.setHeader(
    'Deprecation',
    `@${Math.floor(info.deprecatedAt.getTime() / 1000)}`,
  );
  if (info.sunset) response.setHeader('Sunset', info.sunset.toUTCString());
  if (info.successor) {
    response.setHeader('Link', `<${info.successor}>; rel="successor-version"`);
  }
}

export function apiVersionHeader(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if ((request.path ?? request.url).startsWith('/api/v1')) {
    response.setHeader('X-API-Version', API_VERSION);
  }
  next();
}
