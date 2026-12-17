import { RedisConfigService } from './infra.module';

describe('RedisConfigService', () => {
  const original = { ...process.env };

  beforeEach(() => {
    delete process.env.REDIS_URL;
    delete process.env.REDIS_ENABLED;
  });

  afterAll(() => {
    process.env = original;
  });

  it('is disabled by default', () => {
    expect(new RedisConfigService()).toMatchObject({
      enabled: false,
      url: 'redis://localhost:6379',
    });
  });

  it('reads a valid enabled configuration', () => {
    process.env.REDIS_ENABLED = 'true';
    process.env.REDIS_URL = 'rediss://cache:6380';

    expect(new RedisConfigService()).toMatchObject({
      enabled: true,
      url: 'rediss://cache:6380',
    });
  });

  it('requires a URL when enabled', () => {
    process.env.REDIS_ENABLED = 'true';

    expect(() => new RedisConfigService()).toThrow('REDIS_URL is required');
  });

  it('rejects a non-Redis URL', () => {
    process.env.REDIS_URL = 'http://cache:6379';

    expect(() => new RedisConfigService()).toThrow('valid Redis URL');
  });
});
