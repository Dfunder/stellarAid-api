import { INestApplication } from '@nestjs/common';
import type { Request, Response } from 'express';
import { configureSecurityHeaders, securityHeaders } from './security-headers';

function headersFor(path: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const response = {
    setHeader: (name: string, value: string) => {
      headers[name.toLowerCase()] = value;
    },
    removeHeader: jest.fn(),
  } as unknown as Response;
  securityHeaders({ path } as Request, response, jest.fn());
  return headers;
}

function fakeApp() {
  const disable = jest.fn();
  const use = jest.fn();
  const app = {
    use,
    getHttpAdapter: () => ({ getInstance: () => ({ disable }) }),
  } as unknown as INestApplication;
  return { app, use, disable };
}

describe('security headers', () => {
  const original = process.env.SECURITY_HEADERS_ENABLED;

  afterEach(() => {
    if (original === undefined) delete process.env.SECURITY_HEADERS_ENABLED;
    else process.env.SECURITY_HEADERS_ENABLED = original;
  });

  it('locks down API responses', () => {
    const headers = headersFor('/api/v1');

    expect(headers['content-security-policy']).toContain("default-src 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['strict-transport-security']).toBeDefined();
  });

  it('uses the docs policy under the docs path', () => {
    expect(headersFor('/api/v1/docs')['content-security-policy']).toContain(
      "script-src 'self'",
    );
  });

  it('installs the middleware and disables x-powered-by by default', () => {
    delete process.env.SECURITY_HEADERS_ENABLED;
    const { app, use, disable } = fakeApp();

    configureSecurityHeaders(app);

    expect(disable).toHaveBeenCalledWith('x-powered-by');
    expect(use).toHaveBeenCalledWith(securityHeaders);
  });

  it('skips the middleware when disabled', () => {
    process.env.SECURITY_HEADERS_ENABLED = 'false';
    const { app, use, disable } = fakeApp();

    configureSecurityHeaders(app);

    expect(disable).toHaveBeenCalledWith('x-powered-by');
    expect(use).not.toHaveBeenCalled();
  });
});
