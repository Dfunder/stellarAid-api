import {
  attachErrorListener,
  DAILY_JOB_OPTIONS,
  DEFAULT_JOB_OPTIONS,
} from './queue-defaults';

describe('queue defaults', () => {
  it('logs emitted errors instead of throwing', () => {
    const logged: string[] = [];
    let handler: ((error: Error) => void) | undefined;
    attachErrorListener(
      { on: (_event, listener) => (handler = listener) },
      'worker',
      'media',
      { error: (message: unknown) => void logged.push(String(message)) },
    );
    handler?.(new Error('ECONNRESET'));
    expect(logged[0]).toContain('ECONNRESET');
  });

  it('retries daily jobs', () => {
    expect(DAILY_JOB_OPTIONS.attempts).toBeGreaterThan(1);
  });
});

describe('queue default options', () => {
  it('retries with exponential backoff', () => {
    expect(DEFAULT_JOB_OPTIONS.attempts).toBe(3);
    expect(DEFAULT_JOB_OPTIONS.backoff).toEqual({
      type: 'exponential',
      delay: 1000,
    });
  });

  it('bounds retained jobs by age and count', () => {
    expect(DEFAULT_JOB_OPTIONS.removeOnComplete).toEqual({
      age: 86_400,
      count: 1000,
    });
    expect(DEFAULT_JOB_OPTIONS.removeOnFail).toEqual({
      age: 604_800,
      count: 5000,
    });
  });

  it('only overrides attempts for daily jobs', () => {
    expect(DAILY_JOB_OPTIONS).toEqual({ ...DEFAULT_JOB_OPTIONS, attempts: 5 });
  });

  it('logs every error with the kind and name', () => {
    const error = jest.fn();
    const listeners: Array<(value: Error) => void> = [];
    attachErrorListener(
      { on: (_event, listener) => listeners.push(listener) },
      'queue',
      'emails',
      { error },
    );
    listeners[0](new Error('first'));
    listeners[0](new Error(''));

    expect(error.mock.calls).toEqual([
      ['Queue queue error (emails): first'],
      ['Queue queue error (emails): '],
    ]);
  });
});
