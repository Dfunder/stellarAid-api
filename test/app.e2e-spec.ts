import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src';
import { createConfiguredApp } from './../src/bootstrap';
import { validateEnvironment } from './../src/config/environment';

describe('AppController (e2e)', () => {
  let app: INestApplication<App> | undefined;

  beforeEach(async () => {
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
  });

  it('/api/v1 (GET)', () => {
    return request(app!.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Content-Type', /application\/json/)
      .expect(({ body }) => {
        expect(body).toBe('Hello World!');
      });
  });

  it('/api/v1/admin/analytics (GET) fails closed', () => {
    return request(app!.getHttpServer())
      .get('/api/v1/admin/analytics')
      .expect(401);
  });

  it('serves Swagger UI and documents the active routes', async () => {
    await request(app!.getHttpServer())
      .get('/api/v1/docs')
      .expect(200)
      .expect('Content-Type', /html/);

    const response = await request(app!.getHttpServer())
      .get('/api/v1/docs-json')
      .expect(200);

    expect(response.body.paths).toMatchObject({
      '/api/v1': {
        get: {
          responses: {
            '200': {
              description: 'The current API greeting.',
            },
          },
        },
      },
      '/api/v1/admin/analytics': {
        get: {
          responses: {
            '401': {
              description:
                'Admin authentication and authorization are not configured.',
            },
          },
        },
      },
    });

    const stubResponses = [
      ['/api/v1/auth/register', 'post', 'Registration is not implemented yet.'],
      [
        '/api/v1/auth/wallet-login',
        'post',
        'Wallet login is not implemented yet.',
      ],
      [
        '/api/v1/campaigns',
        'post',
        'Campaign creation is not implemented yet.',
      ],
      ['/api/v1/campaigns', 'get', 'Campaign listing is not implemented yet.'],
      [
        '/api/v1/campaigns/{id}',
        'get',
        'Campaign lookup is not implemented yet.',
      ],
      [
        '/api/v1/donations',
        'post',
        'Donation tracking is not implemented yet.',
      ],
      ['/api/v1/donations', 'get', 'Donation listing is not implemented yet.'],
    ] as const;

    for (const [path, method, description] of stubResponses) {
      const responses = response.body.paths[path][method].responses as Record<
        string,
        { description: string }
      >;
      expect(
        Object.keys(responses).filter((status) => status === '501'),
      ).toHaveLength(1);
      expect(responses['501'].description).toBe(description);
    }
  });

  it('returns descriptive liveness metadata', async () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pkg = require('../package.json') as { version: string };
    const response = await request(app!.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);

    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'stellarAid-api',
      version: pkg.version,
    });
    expect((response.body as { timestamp: string }).timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T/,
    );
  });

  it('returns descriptive readiness metadata', async () => {
    const response = await request(app!.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200);

    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'stellarAid-api',
      checks: {
        database: 'not-configured',
        redis: 'not-configured',
      },
    });
  });

  it('returns service version metadata', async () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pkg = require('../package.json') as { name: string; version: string };
    const response = await request(app!.getHttpServer())
      .get('/api/v1/version')
      .expect(200);

    expect(response.body).toMatchObject({
      name: pkg.name,
      version: pkg.version,
    });
    expect(typeof response.body.environment).toBe('string');
  });

  it('/api/v1 (GET) supports cache validation', async () => {
    const first = await request(app!.getHttpServer())
      .get('/api/v1')
      .expect(200);

    expect(first.headers['etag']).toBeDefined();
    expect(first.headers['cache-control']).toContain('public');

    await request(app!.getHttpServer())
      .get('/api/v1')
      .set('If-None-Match', first.headers['etag'])
      .expect(304);
  });

  it('missing routes include a machine-readable error code', async () => {
    const response = await request(app!.getHttpServer())
      .get('/api/v1/missing')
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
    });
  });

  it('mounts scaffolded feature controllers', async () => {
    await request(app!.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'a@example.com' })
      .expect(501);

    await request(app!.getHttpServer()).get('/api/v1/campaigns').expect(501);
    await request(app!.getHttpServer()).get('/api/v1/donations').expect(501);
  });

  it('returns standard envelope for malformed JSON bodies', async () => {
    const response = await request(app!.getHttpServer())
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      code: 'BAD_REQUEST',
      path: '/api/v1/auth/register',
    });
    expect(typeof response.body.timestamp).toBe('string');
    expect(typeof response.body.message).toBe('string');
  });

  it('returns standard envelope for oversized JSON bodies', async () => {
    const response = await request(app!.getHttpServer())
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send({ email: 'a'.repeat(2 * 1024 * 1024) })
      .expect(413);

    expect(response.body).toMatchObject({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      path: '/api/v1/auth/register',
    });
    expect(typeof response.body.timestamp).toBe('string');
  });

  it('/api/v1 (GET) returns an explicit JSON content type', () => {
    return request(app!.getHttpServer())
      .get('/api/v1')
      .set('Accept', 'application/json')
      .expect(200)
      .expect('Content-Type', /application\/json/)
      .expect(({ body }) => {
        expect(body).toBe('Hello World!');
      });
  });

  it('rejects mutation requests with JSON body but missing content-type', async () => {
    const response = await request(app!.getHttpServer())
      .post('/api/v1/auth/register')
      .set('Content-Type', '')
      .send('{"email":"a@example.com"}')
      .expect(415);

    expect(response.body).toMatchObject({
      statusCode: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      path: '/api/v1/auth/register',
    });
  });

  it('allows empty mutation request without content-type when no body is declared', async () => {
    await request(app!.getHttpServer())
      .post('/api/v1/auth/register')
      .unset('Content-Type')
      .expect((res) => {
        expect([400, 404, 415, 501]).toContain(res.status);
      });
  });
  describe('X-Powered-By', () => {
    it('is disabled on the Express instance, not only stripped by Helmet', () => {
      const instance = app!.getHttpAdapter().getInstance() as {
        get(setting: string): unknown;
      };
      expect(instance.get('x-powered-by')).toBe(false);
    });

    it('is not sent on success, error, or docs responses', async () => {
      const responses = [
        await request(app!.getHttpServer()).get('/api/v1').expect(200),
        await request(app!.getHttpServer()).get('/api/v1/missing').expect(404),
        await request(app!.getHttpServer())
          .get('/api/v1')
          .set('Accept', 'text/html')
          .expect(406),
        await request(app!.getHttpServer()).get('/api/v1/docs').expect(200),
      ];

      for (const response of responses) {
        expect(response.headers['x-powered-by']).toBeUndefined();
      }
    });
  });

  describe('security headers', () => {
    it('sets Helmet headers and a locked-down CSP on API responses', async () => {
      const response = await request(app!.getHttpServer())
        .get('/api/v1')
        .expect(200);

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['strict-transport-security']).toBeDefined();
      expect(response.headers['referrer-policy']).toBeDefined();
      expect(response.headers['cross-origin-resource-policy']).toBe(
        'cross-origin',
      );
      expect(response.headers['content-security-policy']).toContain(
        "default-src 'none'",
      );
      expect(response.headers['content-security-policy']).toContain(
        "frame-ancestors 'none'",
      );
    });

    it('sets the same headers on error responses', async () => {
      const notFound = await request(app!.getHttpServer())
        .get('/api/v1/missing')
        .expect(404);
      const notAcceptable = await request(app!.getHttpServer())
        .get('/api/v1')
        .set('Accept', 'text/html')
        .expect(406);

      for (const response of [notFound, notAcceptable]) {
        expect(response.headers['x-content-type-options']).toBe('nosniff');
        expect(response.headers['content-security-policy']).toContain(
          "default-src 'none'",
        );
      }
    });

    it('uses a policy Swagger UI can run under on the docs pages', async () => {
      const response = await request(app!.getHttpServer())
        .get('/api/v1/docs')
        .expect(200);
      const csp = response.headers['content-security-policy'];

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toContain("default-src 'none'");
      expect(csp).not.toContain('upgrade-insecure-requests');

      // script-src 'self' blocks inline scripts, so the page must not use any.
      const scriptTags = response.text.match(/<script\b[^>]*>/gi) ?? [];
      expect(scriptTags.length).toBeGreaterThan(0);
      for (const tag of scriptTags) {
        expect(tag).toMatch(/\bsrc=/i);
      }
    });
  });
});
