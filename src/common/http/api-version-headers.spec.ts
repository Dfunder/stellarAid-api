import type { Request, Response } from 'express';
import { apiVersionHeader, setDeprecationHeaders } from './api-version-headers';

function recorder() {
  const headers: Record<string, string> = {};
  const response = {
    setHeader: (name: string, value: string) => {
      headers[name] = value;
    },
  } as unknown as Response;
  return { headers, response };
}

describe('API version headers', () => {
  it('adds the version to API paths only', () => {
    const api = recorder();
    apiVersionHeader({ path: '/api/v1' } as Request, api.response, jest.fn());
    expect(api.headers['X-API-Version']).toBe('1');

    const other = recorder();
    apiVersionHeader({ path: '/' } as Request, other.response, jest.fn());
    expect(other.headers).toEqual({});
  });

  it('writes deprecation metadata', () => {
    const { headers, response } = recorder();

    setDeprecationHeaders(response, {
      deprecatedAt: new Date('2026-07-01T00:00:00Z'),
      sunset: new Date('2027-01-01T00:00:00Z'),
      successor: '/api/v2/example',
    });

    expect(headers).toEqual({
      Deprecation: '@1782864000',
      Sunset: 'Fri, 01 Jan 2027 00:00:00 GMT',
      Link: '</api/v2/example>; rel="successor-version"',
    });
  });
});
