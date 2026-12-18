import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import {
  BodyParserExceptionFilter,
  getBodyParserStatus,
  isBodyParserError,
} from './body-parser-exception.filter';

describe('BodyParserExceptionFilter', () => {
  const createHost = (url = '/api/v1/test') => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const request = { url };
    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
        getRequest: () => request,
      }),
    } as unknown as ArgumentsHost;

    return { host, response, request };
  };

  it('recognises body-parser error types', () => {
    expect(isBodyParserError({ type: 'entity.too.large' })).toBe(true);
    expect(isBodyParserError({ type: 'entity.parse.failed' })).toBe(true);
    expect(isBodyParserError(new Error('boom'))).toBe(false);
    expect(isBodyParserError(null)).toBe(false);
  });

  it('maps body-parser statuses', () => {
    expect(getBodyParserStatus('entity.too.large')).toBe(
      HttpStatus.PAYLOAD_TOO_LARGE,
    );
    expect(getBodyParserStatus('entity.parse.failed')).toBe(
      HttpStatus.BAD_REQUEST,
    );
  });

  it('returns standard envelope for malformed JSON body-parser errors', () => {
    const filter = new BodyParserExceptionFilter();
    const { host, response } = createHost('/api/v1/auth/register');

    filter.catch(
      { type: 'entity.parse.failed', message: 'Unexpected token' },
      host,
    );

    expect(response.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'BAD_REQUEST',
        message: 'Unexpected token',
        path: '/api/v1/auth/register',
        timestamp: expect.any(String),
      }),
    );
  });

  it('returns standard envelope for payload-too-large body-parser errors', () => {
    const filter = new BodyParserExceptionFilter();
    const { host, response } = createHost('/api/v1/campaigns');

    filter.catch(
      { type: 'entity.too.large', message: 'request entity too large' },
      host,
    );

    expect(response.status).toHaveBeenCalledWith(HttpStatus.PAYLOAD_TOO_LARGE);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'request entity too large',
        path: '/api/v1/campaigns',
        timestamp: expect.any(String),
      }),
    );
  });

  it('rethrows non-body-parser errors', () => {
    const filter = new BodyParserExceptionFilter();
    const { host } = createHost();
    const err = new Error('boom');

    expect(() => filter.catch(err, host)).toThrow(err);
  });
});
