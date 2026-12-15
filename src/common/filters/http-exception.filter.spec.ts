import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from './error-code';
import { HttpExceptionFilter } from './http-exception.filter';

function createHost(url = '/api/campaigns/1') {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('HttpExceptionFilter', () => {
  const filter = new HttpExceptionFilter();

  it('formats an HttpException with a string message', () => {
    const { host, status, json } = createHost('/api/campaigns/42');
    filter.catch(
      new HttpException('Campaign not found', HttpStatus.NOT_FOUND),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    const body = json.mock.calls[0][0];
    expect(body).toEqual({
      statusCode: 404,
      code: ERROR_CODES.NOT_FOUND,
      message: 'Campaign not found',
      path: '/api/campaigns/42',
      timestamp: expect.any(String),
    });
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });

  it('joins array messages from an HttpException object response', () => {
    const { host, status, json } = createHost('/api/donations');
    filter.catch(
      new HttpException(
        { message: ['amount must be positive', 'currency is required'] },
        HttpStatus.BAD_REQUEST,
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: ERROR_CODES.BAD_REQUEST,
        message: 'amount must be positive; currency is required',
        path: '/api/donations',
      }),
    );
  });

  it('maps body-parser errors to their status and error code', () => {
    const { host, status, json } = createHost('/api/upload');
    filter.catch(
      { type: 'entity.too.large', message: 'request entity too large' },
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.PAYLOAD_TOO_LARGE);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 413,
        code: ERROR_CODES.PAYLOAD_TOO_LARGE,
        message: 'request entity too large',
        path: '/api/upload',
      }),
    );
  });

  it('maps unknown errors to 500 INTERNAL_SERVER_ERROR', () => {
    const { host, status, json } = createHost('/api/health');
    filter.catch(new Error('unexpected database failure'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
        path: '/api/health',
      }),
    );
  });
});
