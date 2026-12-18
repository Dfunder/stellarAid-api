import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { createConfiguredApp } from './../src/bootstrap';
import { validateEnvironment } from './../src/config/environment';

describe('Error envelope, headers and docs (e2e)', () => {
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

  // Express has no 405 handling: an unsupported method is an unmatched route.
  it.each(['post', 'delete'] as const)(
    'answers %s /api/v1 with the 404 envelope',
    async (method) => {
      const response = await request(app.getHttpServer())
        [method]('/api/v1')
        .expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
        path: '/api/v1',
      });
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('timestamp');
    },
  );

  it('sends the API version header on success and errors', async () => {
    for (const path of ['/api/v1', '/api/v1/missing']) {
      const response = await request(app.getHttpServer()).get(path);
      expect(response.headers['x-api-version']).toBe('1');
    }
  });

  it('documents examples for version and health', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/docs-json')
      .expect(200);
    const { paths } = response.body as { paths: Record<string, unknown> };

    for (const path of ['version', 'health/live', 'health/ready']) {
      expect(JSON.stringify(paths[`/api/v1/${path}`])).toContain('"example"');
    }
  });
});

describe('Swagger disabled (e2e)', () => {
  const original = process.env.SWAGGER_ENABLED;

  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.SWAGGER_ENABLED = 'false';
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
    if (original === undefined) delete process.env.SWAGGER_ENABLED;
    else process.env.SWAGGER_ENABLED = original;
  });

  it('does not serve the docs', async () => {
    await request(app.getHttpServer()).get('/api/v1/docs').expect(404);
    await request(app.getHttpServer()).get('/api/v1/docs-json').expect(404);
  });
});
