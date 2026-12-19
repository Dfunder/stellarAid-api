import {
  clampOffset,
  MAX_SEARCH_OFFSET,
  withTiebreaker,
} from './search-query';

describe('search-query', () => {
  it('clamps offsets', () => {
    expect(clampOffset(-5)).toBe(0);
    expect(clampOffset(1e9)).toBe(MAX_SEARCH_OFFSET);
    expect(clampOffset(Number.NaN)).toBe(0);
  });

  it('appends an id tiebreaker once', () => {
    const once = withTiebreaker([{ createdAt: 'desc' }]);
    expect(once).toEqual([{ createdAt: 'desc' }, { id: 'asc' }]);
    expect(withTiebreaker(once)).toEqual(once);
  });
});

describe('search-query edge cases', () => {
  it.each([
    [0, 0],
    [0.9, 0],
    [25.7, 25],
    [MAX_SEARCH_OFFSET, MAX_SEARCH_OFFSET],
    [MAX_SEARCH_OFFSET + 1, MAX_SEARCH_OFFSET],
    [Number.POSITIVE_INFINITY, 0],
    [Number.NEGATIVE_INFINITY, 0],
  ])('clamps %p to %p', (input, expected) => {
    expect(clampOffset(input)).toBe(expected);
  });

  it('orders by the tiebreaker alone when nothing else is given', () => {
    expect(withTiebreaker([])).toEqual([{ id: 'asc' }]);
  });

  it('keeps the direction of an existing tiebreaker', () => {
    expect(withTiebreaker([{ id: 'desc' }])).toEqual([{ id: 'desc' }]);
  });

  it('accepts a custom column and does not mutate the input', () => {
    const orderBy: Array<Record<string, 'asc' | 'desc'>> = [{ name: 'asc' }];

    expect(withTiebreaker(orderBy, 'slug')).toEqual([
      { name: 'asc' },
      { slug: 'asc' },
    ]);
    expect(orderBy).toEqual([{ name: 'asc' }]);
  });
});
