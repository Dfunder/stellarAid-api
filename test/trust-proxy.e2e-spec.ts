import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from './../src';
import { configureApp } from './../src/app.setup';

describe('trust proxy', () => {
  const original = process.env.TRUST_PROXY;

  afterEach(() => {
    if (original === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = original;
  });

  async function trustProxySetting(value?: string): Promise<unknown> {
    if (value === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = value;

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app: INestApplication = module.createNestApplication({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();
    const instance = app.getHttpAdapter().getInstance() as {
      get(setting: string): unknown;
    };
    const setting = instance.get('trust proxy');
    await app.close();
    return setting;
  }

  it('is off by default', async () => {
    await expect(trustProxySetting()).resolves.toBe(false);
  });

  it('accepts a hop count and treats "true" as one hop', async () => {
    await expect(trustProxySetting('2')).resolves.toBe(2);
    await expect(trustProxySetting('true')).resolves.toBe(1);
  });
});
