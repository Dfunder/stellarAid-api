import { buildRetentionWhere, validatePayment } from './retention-and-cache';

const DAY = 86_400_000;

describe('buildRetentionWhere', () => {
  const now = new Date('2026-01-31T00:00:00Z');
  const cutoff = (value?: number | string) =>
    buildRetentionWhere(now, value).emailVerification.createdAt.lt.getTime();

  it('defaults to 30 days', () => {
    delete process.env.REVOKED_TOKEN_RETENTION_DAYS;
    expect(cutoff()).toBe(now.getTime() - 30 * DAY);
  });

  it('accepts positive integers', () => {
    expect(cutoff('7')).toBe(now.getTime() - 7 * DAY);
    expect(cutoff(1)).toBe(now.getTime() - DAY);
  });

  it.each(['', 'abc', '0', '-1', '1.5', '7d', 0, NaN])(
    'rejects %p',
    (value) => {
      expect(() => cutoff(value)).toThrow('positive integer');
    },
  );
});

describe('validatePayment amounts', () => {
  const base = {
    destination: 'D',
    asset: 'XLM',
    memo: 'm',
    source: 'S',
  };
  const check = (expected: string, actual: string) =>
    validatePayment(
      { ...base, amount: expected, intentExpiresAt: new Date(1000) },
      { ...base, amount: actual, createdAt: new Date(0) },
    );

  it('treats equal decimals as equal', () => {
    expect(check('1', '1.000').ok).toBe(true);
    expect(check('010.50', '10.5').ok).toBe(true);
  });

  it('does not round large or precise values', () => {
    expect(check('9007199254740993', '9007199254740992').ok).toBe(false);
    expect(check('0.10000000000000001', '0.1').ok).toBe(false);
  });

  it.each(['', '1e3', '-1', '1.', '.5', ' 1', 'NaN'])('rejects %p', (value) => {
    expect(check('1', value)).toEqual({ ok: false, reason: 'invalid amount' });
  });
});
