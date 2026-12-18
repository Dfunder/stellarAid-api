import type { INestApplication } from '@nestjs/common';
import { json, urlencoded } from 'express';
import type { Environment } from '../../config/environment';

export const DEFAULT_BODY_LIMIT = '1mb';

function resolveLimit(
  name: 'JSON_BODY_LIMIT' | 'URLENCODED_BODY_LIMIT',
  env: Environment,
): string {
  const value = env[name]?.trim();
  if (!value) return DEFAULT_BODY_LIMIT;

  const match = /^(\d+)(?:b|kb|mb|gb)?$/i.exec(value);
  if (!match || Number(match[1]) < 1) {
    throw new Error(
      `Invalid ${name} environment variable: "${value}". Expected a positive byte value such as 1mb.`,
    );
  }

  return value.toLowerCase();
}

export function configureBodyParser(
  app: INestApplication,
  env: Environment,
): void {
  const jsonLimit = resolveLimit('JSON_BODY_LIMIT', env);
  const urlencodedLimit = resolveLimit('URLENCODED_BODY_LIMIT', env);

  app.use(json({ limit: jsonLimit }));
  app.use(
    urlencoded({
      extended: true,
      limit: urlencodedLimit,
    }),
  );
}
