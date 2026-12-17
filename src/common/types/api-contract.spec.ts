import {
  buildPageMeta,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  normalizePageQuery,
} from './api-contract';

describe('normalizePageQuery', () => {
  it('uses the defaults', () => {
    expect(normalizePageQuery()).toEqual({
      page: 1,
      limit: DEFAULT_LIMIT,
      skip: 0,
    });
  });

  it('clamps to the minimum and maximum', () => {
    expect(normalizePageQuery({ page: -3, limit: -5 })).toEqual({
      page: 1,
      limit: 1,
      skip: 0,
    });
    expect(normalizePageQuery({ limit: 5000 }).limit).toBe(MAX_LIMIT);
  });

  it('falls back for invalid numbers and floors fractions', () => {
    expect(normalizePageQuery({ page: Number.NaN, limit: 0 })).toEqual({
      page: 1,
      limit: DEFAULT_LIMIT,
      skip: 0,
    });
    expect(normalizePageQuery({ page: 3.9, limit: 10.9 })).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
    });
  });
});

describe('buildPageMeta', () => {
  it.each([
    [0, 1],
    [1, 1],
    [20, 1],
    [21, 2],
  ])('reports %i items as %i page(s)', (total, totalPages) => {
    expect(buildPageMeta(total, 1, 20)).toEqual({
      page: 1,
      limit: 20,
      total,
      totalPages,
    });
  });
});
