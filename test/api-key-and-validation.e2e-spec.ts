import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src';
import { createConfiguredApp } from './../src/bootstrap';
import { validateEnvironment } from './../src/config/environment';

describe('ApiKeyGuard and global ValidationPipe (e2e)', () => {
  const originalApiKey = process.env.API_KEY;
  let app: INestApplication<App> | undefined;

  beforeEach(async () => {
    process.env.API_KEY = 'e2e-test-key';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = await createConfiguredApp(validateEnvironment(), () =>
      moduleFixture.createNestApplication({ bodyParser: false }),
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
      app = undefined;
    }
    if (originalApiKey === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = originalApiKey;
  });

  describe('GET /api/v1/internal/status (ApiKeyGuard)', () => {
    it('accepts the configured key', () =>
      request(app!.getHttpServer())
        .get('/api/v1/internal/status')
        .set('x-api-key', 'e2e-test-key')
        .expect(200)
        .expect(({ body }) => expect(body).toEqual({ status: 'ok' })));

    it('rejects a missing key', () =>
      request(app!.getHttpServer()).get('/api/v1/internal/status').expect(401));

    it('rejects a wrong key', () =>
      request(app!.getHttpServer())
        .get('/api/v1/internal/status')
        .set('x-api-key', 'wrong-key')
        .expect(401));

    it('fails closed when API_KEY is unset', async () => {
      delete process.env.API_KEY;
      await request(app!.getHttpServer())
        .get('/api/v1/internal/status')
        .set('x-api-key', 'e2e-test-key')
        .expect(401);
    });

    it('documents the x-api-key scheme in Swagger', async () => {
      const { body } = await request(app!.getHttpServer())
        .get('/api/v1/docs-json')
        .expect(200);

      expect(body.components.securitySchemes['api-key']).toEqual({
        type: 'apiKey',
        in: 'header',
        name: 'x-api-key',
      });
      expect(body.paths['/api/v1/internal/status'].get.security).toEqual([
        { 'api-key': [] },
      ]);
    });
  });

  describe('POST /api/v1/analytics/events (ValidationPipe)', () => {
    const valid = {
      type: 'campaign_viewed',
      properties: { campaignId: 'c-1' },
    };

    it('passes a valid payload through the pipe', () =>
      // No event store is configured, so a payload that clears validation gets 503.
      request(app!.getHttpServer())
        .post('/api/v1/analytics/events')
        .send(valid)
        .expect(503));

    it('rejects unknown fields with 400 (forbidNonWhitelisted)', () =>
      request(app!.getHttpServer())
        .post('/api/v1/analytics/events')
        .send({ ...valid, isAdmin: true })
        .expect(400)
        .expect(({ body }) => {
          expect(body.code).toBeDefined();
          expect(body.details).toEqual(
            expect.arrayContaining([
              { field: 'isAdmin', message: 'should not exist' },
            ]),
          );
        }));

    it('rejects a wrong type with 400', () =>
      request(app!.getHttpServer())
        .post('/api/v1/analytics/events')
        .send({ type: 123, properties: 'not-an-object' })
        .expect(400)
        .expect(({ body }) => {
          expect(body.details).toEqual(
            expect.arrayContaining([
              { field: 'type', message: 'must be a string' },
              { field: 'properties', message: 'must be an object' },
            ]),
          );
        }));

    it('rejects missing required fields with 400', () =>
      request(app!.getHttpServer())
        .post('/api/v1/analytics/events')
        .send({})
        .expect(400)
        .expect(({ body }) => {
          const fields = (body.details as { field?: string }[]).map(
            (d) => d.field,
          );
          expect(fields).toEqual(
            expect.arrayContaining(['type', 'properties']),
          );
        }));
  });
});
