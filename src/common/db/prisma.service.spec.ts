import { PrismaClientLike, PrismaService } from './prisma.service';

describe('PrismaService', () => {
  const original = process.env.DATABASE_URL;

  afterEach(() => {
    if (original === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = original;
  });

  function fakeClient() {
    return {
      $connect: jest.fn().mockResolvedValue(undefined),
      $disconnect: jest.fn().mockResolvedValue(undefined),
      $on: jest.fn(),
    };
  }

  it('connects on init and disconnects on destroy', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pw@localhost:5432/db';
    const client = fakeClient();
    const service = new PrismaService(() => client as PrismaClientLike);

    await service.onModuleInit();
    expect(client.$connect).toHaveBeenCalledTimes(1);
    expect(service.client).toBe(client);

    await service.onModuleDestroy();
    expect(client.$disconnect).toHaveBeenCalledTimes(1);
  });

  it('stays disconnected without DATABASE_URL', async () => {
    delete process.env.DATABASE_URL;
    const factory = jest.fn();
    const service = new PrismaService(factory);

    await service.onModuleInit();

    expect(factory).not.toHaveBeenCalled();
    expect(() => service.client).toThrow('not connected');
  });
});
