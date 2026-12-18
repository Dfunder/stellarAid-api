import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src';
import { createConfiguredApp } from './../src/bootstrap';
import { validateEnvironment } from './../src/config/environment';

describe('Body size limits (e2e)', () => {
  let app: INestApplication<App> | undefined;
  const original = {
    json: process.env.JSON_BODY_LIMIT,
    form: process.env.URLENCODED_BODY_LIMIT,
  };
  const oversized = 'x'.repeat(2048);

  beforeEach(async () => {
    // Small limits keep the test fast and deterministic.
    process.env.JSON_BODY_LIMIT = '1kb';
    process.env.URLENCODED_BODY_LIMIT = '1kb';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = await createConfiguredApp(validateEnvironment(), () =>
      moduleFixture.createNestApplication({ bodyParser: false }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
    app = undefined;
    for (const [key, value] of [
      ['JSON_BODY_LIMIT', original.json],
      ['URLENCODED_BODY_LIMIT', original.form],
    ] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('rejects an oversized JSON body with 413 (#1290)', () => {
    return request(app!.getHttpServer())
      .post('/api/v1/analytics/events')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ padding: oversized }))
      .expect(413);
  });

  it('rejects an oversized urlencoded body with 413 (#1291)', () => {
    return request(app!.getHttpServer())
      .post('/api/v1/analytics/events')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send(`padding=${oversized}`)
      .expect(413);
  });
});
