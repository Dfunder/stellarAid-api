import { ERROR_CODES, errorCodeForStatus } from './error-code';

describe('errorCodeForStatus', () => {
  it.each([
    [400, ERROR_CODES.BAD_REQUEST],
    [401, ERROR_CODES.UNAUTHORIZED],
    [403, ERROR_CODES.FORBIDDEN],
    [404, ERROR_CODES.NOT_FOUND],
    [405, ERROR_CODES.METHOD_NOT_ALLOWED],
    [406, ERROR_CODES.NOT_ACCEPTABLE],
    [408, ERROR_CODES.REQUEST_TIMEOUT],
    [409, ERROR_CODES.CONFLICT],
    [413, ERROR_CODES.PAYLOAD_TOO_LARGE],
    [415, ERROR_CODES.UNSUPPORTED_MEDIA_TYPE],
    [429, ERROR_CODES.TOO_MANY_REQUESTS],
    [500, ERROR_CODES.INTERNAL_SERVER_ERROR],
    [501, ERROR_CODES.NOT_IMPLEMENTED],
    [503, ERROR_CODES.SERVICE_UNAVAILABLE],
    [504, ERROR_CODES.GATEWAY_TIMEOUT],
  ])('maps %i to %s', (status, code) => {
    expect(errorCodeForStatus(status)).toBe(code);
  });

  it('falls back to INTERNAL_SERVER_ERROR for unmapped statuses', () => {
    expect(errorCodeForStatus(502)).toBe(ERROR_CODES.INTERNAL_SERVER_ERROR);
  });
});
