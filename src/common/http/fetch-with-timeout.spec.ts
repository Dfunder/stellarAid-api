import {
  DEFAULT_FETCH_TIMEOUT_MS,
  fetchOrThrowTimeout,
  FetchTimeoutError,
  fetchWithTimeout,
} from './fetch-with-timeout';

/** A fetch that only settles when its signal aborts. */
function hangingFetch(
  _input: unknown,
  init?: RequestInit,
): Promise<Response> {
  return new Promise((_resolve, reject) => {
    const signal = init!.signal!;
    const fail = () => reject(signal.reason as Error);
    if (signal.aborted) fail();
    else signal.addEventListener('abort', fail);
  });
}

describe('fetchWithTimeout', () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(new Response());
  });

  afterEach(() => jest.restoreAllMocks());

  it('applies the default timeout signal', async () => {
    const timeoutSpy = jest.spyOn(AbortSignal, 'timeout');

    await fetchWithTimeout('https://example.test');

    expect(timeoutSpy).toHaveBeenCalledWith(DEFAULT_FETCH_TIMEOUT_MS);
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('combines a caller signal with the timeout', async () => {
    fetchSpy.mockImplementation(hangingFetch);
    const controller = new AbortController();
    const pending = fetchWithTimeout('https://example.test', {
      signal: controller.signal,
    });

    controller.abort(new Error('caller gave up'));

    await expect(pending).rejects.toThrow('caller gave up');
  });

  it('maps a timeout to FetchTimeoutError', async () => {
    fetchSpy.mockImplementation(hangingFetch);

    await expect(
      fetchOrThrowTimeout('https://example.test', {}, 5),
    ).rejects.toBeInstanceOf(FetchTimeoutError);
  });

  it('preserves other errors', async () => {
    const failure = new TypeError('network down');
    fetchSpy.mockRejectedValue(failure);

    await expect(fetchOrThrowTimeout('https://example.test')).rejects.toBe(
      failure,
    );
  });
});
