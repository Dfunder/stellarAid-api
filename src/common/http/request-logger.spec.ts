import { Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { RequestLoggerMiddleware } from './app-http.extras';

describe('RequestLoggerMiddleware', () => {
  it('logs the request id and omits the query string', () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    let finish: () => void = () => undefined;
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/x?token=secret',
      headers: { 'x-request-id': 'abc-123' },
    } as unknown as Request;
    const res = {
      statusCode: 200,
      on: (_event: string, listener: () => void) => {
        finish = listener;
      },
    } as unknown as Response;

    new RequestLoggerMiddleware().use(req, res, jest.fn());
    finish();

    const line = (log.mock.calls as string[][])[0][0];
    expect(line).toContain('requestId=abc-123');
    expect(line).not.toContain('secret');
  });
});
