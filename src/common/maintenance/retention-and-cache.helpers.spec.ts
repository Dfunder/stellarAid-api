import {
  ARTWORK_CACHE_NAMESPACES,
  invalidateArtworkCaches,
  validatePayment,
} from './retention-and-cache';

const expected = {
  destination: 'GDEST',
  asset: 'XLM',
  amount: '10.5',
  memo: 'order-1',
  source: 'GSOURCE',
  intentExpiresAt: new Date('2026-01-01T01:00:00Z'),
};

const actual = {
  destination: 'GDEST',
  asset: 'XLM',
  amount: '10.50',
  memo: 'order-1',
  source: 'GSOURCE',
  createdAt: new Date('2026-01-01T00:30:00Z'),
};

describe('validatePayment reasons', () => {
  it('accepts a matching payment', () => {
    expect(validatePayment(expected, actual)).toEqual({ ok: true });
  });

  it.each([
    [{ destination: 'GOTHER' }, 'wrong destination'],
    [{ asset: 'USDC' }, 'wrong asset'],
    [{ amount: '10.4' }, 'wrong amount'],
    [{ memo: 'order-2' }, 'memo mismatch'],
    [{ memo: '' }, 'memo mismatch'],
    [{ source: 'GOTHER' }, 'wrong source wallet'],
    [{ createdAt: new Date('2026-01-01T01:00:00.001Z') }, 'intent expired'],
  ])('rejects %p as %s', (override, reason) => {
    expect(validatePayment(expected, { ...actual, ...override })).toEqual({
      ok: false,
      reason,
    });
  });

  it('accepts a payment made exactly at expiry', () => {
    expect(
      validatePayment(expected, {
        ...actual,
        createdAt: expected.intentExpiresAt,
      }).ok,
    ).toBe(true);
  });
});

describe('invalidateArtworkCaches', () => {
  it('invalidates every artwork namespace once', async () => {
    const invalidate = jest.fn().mockResolvedValue(undefined);

    await invalidateArtworkCaches(invalidate);

    expect(invalidate.mock.calls).toEqual([
      ['artworks:list'],
      ['search'],
      ['marketplace'],
    ]);
    expect(ARTWORK_CACHE_NAMESPACES).toHaveLength(3);
  });

  it('propagates a failed invalidation', async () => {
    const invalidate = jest.fn().mockRejectedValue(new Error('down'));

    await expect(invalidateArtworkCaches(invalidate)).rejects.toThrow('down');
  });
});
