import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

function run(exception: unknown) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url: '/api/v1/things' }),
    }),
  } as unknown as ArgumentsHost;

  new HttpExceptionFilter().catch(exception, host);

  return {
    status: (status.mock.calls as number[][])[0][0],
    body: (json.mock.calls as Record<string, unknown>[][])[0][0],
  };
}

describe('HttpExceptionFilter', () => {
  it('builds the envelope for an HttpException with a string response', () => {
    const { status, body } = run(new HttpException('Nope', 403));

    expect(status).toBe(403);
    expect(body).toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'Nope',
      path: '/api/v1/things',
    });
    expect(body.timestamp).toEqual(expect.any(String));
  });

  it('uses the message of an object response', () => {
    expect(run(new NotFoundException('Missing thing')).body).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Missing thing',
    });
  });

  it('joins validation message arrays', () => {
    expect(run(new BadRequestException(['a', 'b'])).body.message).toBe('a; b');
  });

  it('distinguishes an unknown key from a field named property', () => {
    const { body } = run(
      new BadRequestException([
        'property isAdmin should not exist',
        'property must be a string',
      ]),
    );

    expect(body.details).toEqual([
      { field: 'isAdmin', message: 'should not exist' },
      { field: 'property', message: 'must be a string' },
    ]);
  });

  it('hides details of unknown errors', () => {
    const { status, body } = run(new Error('secret detail'));

    expect(status).toBe(500);
    expect(body).toMatchObject({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    });
  });
});
