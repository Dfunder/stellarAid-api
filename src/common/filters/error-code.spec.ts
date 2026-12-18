import { errorCodeForStatus } from './error-code';

describe('errorCodeForStatus', () => {
  it('maps statuses the app actually emits', () => {
    expect(errorCodeForStatus(400)).toBe('BAD_REQUEST');
    expect(errorCodeForStatus(401)).toBe('UNAUTHORIZED');
    expect(errorCodeForStatus(403)).toBe('FORBIDDEN');
    expect(errorCodeForStatus(404)).toBe('NOT_FOUND');
    expect(errorCodeForStatus(405)).toBe('METHOD_NOT_ALLOWED');
    expect(errorCodeForStatus(406)).toBe('NOT_ACCEPTABLE');
    expect(errorCodeForStatus(408)).toBe('REQUEST_TIMEOUT');
    expect(errorCodeForStatus(409)).toBe('CONFLICT');
    expect(errorCodeForStatus(413)).toBe('PAYLOAD_TOO_LARGE');
    expect(errorCodeForStatus(415)).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(errorCodeForStatus(429)).toBe('TOO_MANY_REQUESTS');
    expect(errorCodeForStatus(501)).toBe('NOT_IMPLEMENTED');
    expect(errorCodeForStatus(503)).toBe('SERVICE_UNAVAILABLE');
    expect(errorCodeForStatus(504)).toBe('GATEWAY_TIMEOUT');
  });

  it('still falls back to INTERNAL_SERVER_ERROR for anything unmapped', () => {
    expect(errorCodeForStatus(418)).toBe('INTERNAL_SERVER_ERROR');
  });
});
