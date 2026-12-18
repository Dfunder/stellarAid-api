import * as fs from 'node:fs';
import { getAppIdentity, resetPackageMetadataCache } from './app-identity';

jest.mock('node:fs', () => {
  const actual = jest.requireActual<typeof import('node:fs')>('node:fs');
  return {
    ...actual,
    readFileSync: jest.fn((...args: Parameters<typeof actual.readFileSync>) =>
      actual.readFileSync(...args),
    ),
  };
});

describe('getAppIdentity', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const readFileSyncMock = fs.readFileSync as jest.MockedFunction<
    typeof fs.readFileSync
  >;

  beforeEach(() => {
    resetPackageMetadataCache();
    readFileSyncMock.mockClear();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('reads package.json only once across repeated calls and returns expected payload', () => {
    const first = getAppIdentity();
    const second = getAppIdentity();
    const third = getAppIdentity();

    expect(readFileSyncMock).toHaveBeenCalledTimes(1);
    expect(first.name).toBe('stellarAid-api');
    expect(first.version.length).toBeGreaterThan(0);
    expect(first.environment).toBe(process.env.NODE_ENV ?? 'development');
    expect(second).toEqual(first);
    expect(third).toEqual(first);
  });

  it('reflects NODE_ENV changes without re-reading package.json', () => {
    process.env.NODE_ENV = 'test';
    const first = getAppIdentity();
    process.env.NODE_ENV = 'production';
    const second = getAppIdentity();

    expect(readFileSyncMock).toHaveBeenCalledTimes(1);
    expect(first.environment).toBe('test');
    expect(second.environment).toBe('production');
  });

  it('falls back to default metadata when package.json is absent', () => {
    readFileSyncMock.mockImplementationOnce(() => {
      throw new Error('ENOENT: no such file or directory');
    });

    const first = getAppIdentity();
    const second = getAppIdentity();

    expect(readFileSyncMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual({
      name: 'stellarAid-api',
      version: '0.0.1',
      environment: process.env.NODE_ENV ?? 'development',
    });
    expect(second).toEqual(first);
  });
});
