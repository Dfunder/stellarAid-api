import { getLogLevels } from './log-level';

describe('getLogLevels', () => {
  it('defaults to log in production', () => {
    expect(getLogLevels({ NODE_ENV: 'production' })).toEqual([
      'fatal',
      'error',
      'warn',
      'log',
    ]);
  });

  it('defaults to debug elsewhere', () => {
    expect(getLogLevels({}).at(-1)).toBe('debug');
  });

  it('honours a valid level, ignoring case', () => {
    expect(getLogLevels({ LOG_LEVEL: 'WARN' })).toEqual([
      'fatal',
      'error',
      'warn',
    ]);
    expect(getLogLevels({ LOG_LEVEL: 'verbose' }).at(-1)).toBe('verbose');
  });

  it('falls back on an invalid level', () => {
    expect(
      getLogLevels({ LOG_LEVEL: 'loud', NODE_ENV: 'production' }).at(-1),
    ).toBe('log');
  });
});
