import { TrendingService } from './trending.service';

const HOUR_MS = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1);

describe('TrendingService edge cases', () => {
  const original = process.env.TRENDING_DECAY_RATE_PER_HOUR;

  afterEach(() => {
    if (original === undefined) delete process.env.TRENDING_DECAY_RATE_PER_HOUR;
    else process.env.TRENDING_DECAY_RATE_PER_HOUR = original;
  });

  it.each(['abc', '-0.5', 'Infinity'])(
    'rejects the configured decay rate %p',
    (value) => {
      process.env.TRENDING_DECAY_RATE_PER_HOUR = value;
      expect(() => new TrendingService()).toThrow(
        'TRENDING_DECAY_RATE_PER_HOUR',
      );
    },
  );

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects the constructor decay rate %p',
    (rate) => {
      expect(() => new TrendingService(rate)).toThrow(RangeError);
    },
  );

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects the event weight %p',
    (weight) => {
      expect(() =>
        new TrendingService(0).updateScore(
          { score: 1, updatedAt: T0 },
          weight,
          T0,
          T0,
        ),
      ).toThrow('Event weight');
    },
  );

  it('rejects non-finite state and timestamps', () => {
    const service = new TrendingService(0);
    expect(() =>
      service.updateScore({ score: Number.NaN, updatedAt: T0 }, 1, T0, T0),
    ).toThrow(RangeError);
    expect(() =>
      service.updateScore({ score: 1, updatedAt: T0 }, 1, Number.NaN, T0),
    ).toThrow(RangeError);
  });

  it('halves the score every half-life', () => {
    const service = new TrendingService(Math.LN2 / 24);
    const state = { score: 16, updatedAt: T0 };

    expect(
      service.updateScore(state, 0, T0, T0 + 24 * HOUR_MS).score,
    ).toBeCloseTo(8);
    expect(
      service.updateScore(state, 0, T0, T0 + 72 * HOUR_MS).score,
    ).toBeCloseTo(2);
  });
});
