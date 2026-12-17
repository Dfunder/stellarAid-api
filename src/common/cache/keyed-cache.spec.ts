import { KeyedCache, unreadNotificationsKey } from './keyed-cache';

describe('KeyedCache', () => {
  it('expires entries after the ttl', () => {
    let now = 0;
    const cache = new KeyedCache<number>(100, () => now);
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    now = 101;
    expect(cache.get('a')).toBeUndefined();
  });

  it('invalidates by prefix', () => {
    const cache = new KeyedCache<number>(1000);
    cache.set(unreadNotificationsKey('u1'), 3);
    cache.set(unreadNotificationsKey('u2'), 5);
    expect(cache.invalidatePrefix('notifications:unread:')).toBe(2);
    expect(cache.get(unreadNotificationsKey('u1'))).toBeUndefined();
  });
});

describe('KeyedCache TTL and invalidation', () => {
  let now = 0;
  let cache: KeyedCache<number>;

  beforeEach(() => {
    now = 0;
    cache = new KeyedCache<number>(100, () => now);
  });

  it('expires an entry exactly at its TTL', () => {
    cache.set('a', 1);
    now = 99;
    expect(cache.get('a')).toBe(1);
    now = 100;
    expect(cache.get('a')).toBeUndefined();
  });

  it('invalidates a single key', () => {
    cache.set('a', 1);
    cache.set('b', 2);
    cache.invalidate('a');
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
  });

  it('invalidates by prefix and reports how many were removed', () => {
    cache.set('user:1', 1);
    cache.set('user:2', 2);
    cache.set('post:1', 3);
    expect(cache.invalidatePrefix('user:')).toBe(2);
    expect(cache.invalidatePrefix('user:')).toBe(0);
    expect(cache.get('post:1')).toBe(3);
  });
});
