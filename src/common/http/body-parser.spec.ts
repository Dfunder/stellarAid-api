import { INestApplication } from '@nestjs/common';
import { validateEnvironment } from '../../config/environment';
import { configureBodyParser } from './body-parser';

describe('configureBodyParser', () => {
  const originalJsonBodyLimit = process.env.JSON_BODY_LIMIT;
  const originalUrlencodedBodyLimit = process.env.URLENCODED_BODY_LIMIT;
  const use = jest.fn();
  const app = { use } as unknown as INestApplication;

  beforeEach(() => {
    delete process.env.JSON_BODY_LIMIT;
    delete process.env.URLENCODED_BODY_LIMIT;
    use.mockClear();
  });

  afterEach(() => {
    if (originalJsonBodyLimit === undefined) delete process.env.JSON_BODY_LIMIT;
    else process.env.JSON_BODY_LIMIT = originalJsonBodyLimit;
    if (originalUrlencodedBodyLimit === undefined)
      delete process.env.URLENCODED_BODY_LIMIT;
    else process.env.URLENCODED_BODY_LIMIT = originalUrlencodedBodyLimit;
  });

  it('installs both parsers with the default limit', () => {
    configureBodyParser(app, validateEnvironment());
    expect(use).toHaveBeenCalledTimes(2);
  });

  it.each(['512kb', '2MB', '100'])('accepts %s', (value) => {
    const env = validateEnvironment({
      ...process.env,
      JSON_BODY_LIMIT: value,
    });
    expect(() => configureBodyParser(app, env)).not.toThrow();
  });

  it('rejects a zero limit at startup', () => {
    const env = {
      ...validateEnvironment(),
      JSON_BODY_LIMIT: '0mb',
    };
    expect(() => configureBodyParser(app, env)).toThrow(
      'Invalid JSON_BODY_LIMIT environment variable',
    );
    expect(use).not.toHaveBeenCalled();
  });

  it('rejects a malformed limit at startup', () => {
    const env = {
      ...validateEnvironment(),
      URLENCODED_BODY_LIMIT: 'huge',
    };
    expect(() => configureBodyParser(app, env)).toThrow(
      'URLENCODED_BODY_LIMIT',
    );
  });
});
