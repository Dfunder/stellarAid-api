import { ManagedRedis } from './managed-redis';

function fakeRedis() {
  return {
    on: jest.fn(),
    quit: jest.fn().mockResolvedValue('OK'),
    disconnect: jest.fn(),
  };
}

describe('ManagedRedis', () => {
  it('creates the client lazily, once, with one error listener', () => {
    const client = fakeRedis();
    const factory = jest.fn(() => client);
    const redis = new ManagedRedis(factory);
    expect(factory).not.toHaveBeenCalled();

    expect(redis.get()).toBe(client);
    expect(redis.get()).toBe(client);

    expect(factory).toHaveBeenCalledTimes(1);
    expect(client.on).toHaveBeenCalledTimes(1);
    expect(client.on).toHaveBeenCalledWith('error', expect.any(Function));
  });

  it('quits on destroy', async () => {
    const client = fakeRedis();
    const redis = new ManagedRedis(() => client);
    redis.get();

    await redis.onModuleDestroy();

    expect(client.quit).toHaveBeenCalledTimes(1);
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects when quit fails', async () => {
    const client = fakeRedis();
    client.quit.mockRejectedValue(new Error('down'));
    const redis = new ManagedRedis(() => client);
    redis.get();

    await redis.onModuleDestroy();

    expect(client.disconnect).toHaveBeenCalledTimes(1);
  });

  it('does not create a client just to shut down', async () => {
    const factory = jest.fn(fakeRedis);

    await new ManagedRedis(factory).onModuleDestroy();

    expect(factory).not.toHaveBeenCalled();
  });
});
