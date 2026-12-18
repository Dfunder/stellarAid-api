import { getRequestId } from './request-id';
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';

describe('getRequestId', () => {
  function request(id?: string | string[]) {
    return { headers: { 'x-request-id': id } } as unknown as ExpressRequest;
  }

  it('prefers the client ID over the response header', () => {
    const getHeader = jest.fn().mockReturnValue('server-id');
    const response = { getHeader } as unknown as ExpressResponse;

    expect(getRequestId(request('client-id'), response)).toBe('client-id');
    expect(getHeader).not.toHaveBeenCalled();
  });

  it.each([
    { incoming: undefined },
    { incoming: '' },
    { incoming: ['first', 'second'] },
  ])('uses the generated response ID for $incoming', ({ incoming }) => {
    const getHeader = jest.fn().mockReturnValue('generated-id');
    const response = { getHeader } as unknown as ExpressResponse;

    expect(getRequestId(request(incoming), response)).toBe('generated-id');
    expect(getHeader).toHaveBeenCalledWith('X-Request-Id');
  });

  it.each([undefined, '', 42])('ignores an unusable response ID %p', (id) => {
    const response = { getHeader: () => id } as unknown as ExpressResponse;
    expect(getRequestId(request(), response)).toBeUndefined();
  });

  it('handles a response without getHeader', () => {
    expect(getRequestId(request(), {} as ExpressResponse)).toBeUndefined();
  });
});
