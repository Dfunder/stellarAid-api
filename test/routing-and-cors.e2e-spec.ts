import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { createConfiguredApp } from './../src/bootstrap';
import { validateEnvironment } from './../src/config/environment';

describe('Routing, docs and CORS (e2e)', () => {
  const origin = 'http://localhost:3001';
  const originalOrigin = process.env.CORS_ORIGIN;
  process.env.CORS_ORIGIN = origin;

  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = await createConfiguredApp(
      validateEnvironment(),
      () =>
        Promise.resolve(
          moduleFixture.createNestApplication({ bodyParser: false }),
        ),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterAll(() => {
    if (originalOrigin === undefined) delete process.env.CORS_ORIGIN;
    else process.env.CORS_ORIGIN = originalOrigin;
  });

  // health is currently under the global prefix; there is no exclusion.
  it('serves health under /api/v1 only', async () => {
    await request(app.getHttpServer()).get('/api/v1/health/live').expect(200);
    await request(app.getHttpServer()).get('/health/live').expect(404);
  });

  it('keeps version under the versioned prefix', async () => {
    await request(app.getHttpServer()).get('/api/v1/version').expect(200);
    await request(app.getHttpServer()).get('/version').expect(404);
  });

  it('serves Swagger UI from the single setup at /api/v1/docs', async () => {
    await request(app.getHttpServer()).get('/api/v1/docs').expect(200);
    await request(app.getHttpServer()).get('/docs').expect(404);
  });

  it('answers a preflight with the explicit policy', async () => {
    const response = await request(app.getHttpServer())
      .options('/api/v1')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);

    expect(response.headers['access-control-allow-methods']).toContain('PATCH');
    expect(response.headers['access-control-allow-headers']).toContain(
      'X-Request-Id',
    );
    expect(response.headers['access-control-max-age']).toBe('600');
  });

  it('exposes X-Request-Id to the browser', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1')
      .set('Origin', origin)
      .expect(200);

    expect(response.headers['access-control-expose-headers']).toContain(
      'X-Request-Id',
    );
  });
});
