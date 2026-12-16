import { validateEnvironment } from './environment';

describe('validateEnvironment', () => {
  const base = { NODE_ENV: 'test' } as NodeJS.ProcessEnv;

  it('accepts valid body limit env vars', () => {
    const env = validateEnvironment({
      ...base,
      JSON_BODY_LIMIT: '2mb',
      URLENCODED_BODY_LIMIT: '512kb',
    });

    expect(env.JSON_BODY_LIMIT).toBe('2mb');
    expect(env.URLENCODED_BODY_LIMIT).toBe('512kb');
  });

  it('rejects invalid body limit env vars', () => {
    expect(() =>
      validateEnvironment({
        ...base,
        JSON_BODY_LIMIT: 'not-a-size',
      }),
    ).toThrow(/JSON_BODY_LIMIT/);
  });
});
