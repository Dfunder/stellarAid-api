import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from './../src';
import { configureApp } from './../src/app.setup';
import { validateEnvironment } from './../src/config/environment';

describe('trust proxy', () => {
  async function trustProxySetting(value?: string): Promise<unknown> {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app: INestApplication = module.createNestApplication({
      bodyParser: false,
    });
    const env = validateEnvironment({
      ...process.env,
      TRUST_PROXY: value,
    });
    configureApp(app, env);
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
