import { INestApplication } from '@nestjs/common';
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
    configureBodyParser(app);
    expect(use).toHaveBeenCalledTimes(2);
  });

  it.each(['512kb', '2MB', '100'])('accepts %s', (value) => {
    process.env.JSON_BODY_LIMIT = value;
    expect(() => configureBodyParser(app)).not.toThrow();
  });

  it('rejects a zero limit at startup', () => {
    process.env.JSON_BODY_LIMIT = '0mb';
    expect(() => configureBodyParser(app)).toThrow(
      'Invalid JSON_BODY_LIMIT environment variable',
    );
    expect(use).not.toHaveBeenCalled();
  });

  it('rejects a malformed limit at startup', () => {
    process.env.URLENCODED_BODY_LIMIT = 'huge';
    expect(() => configureBodyParser(app)).toThrow('URLENCODED_BODY_LIMIT');
  });
});
