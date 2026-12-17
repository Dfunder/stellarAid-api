import type { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

/** OpenAPI shape of the health responses; `checks` only on readiness. */
export function healthSchema(checks: string[] = []): SchemaObject {
  const properties: Record<string, SchemaObject> = {
    status: { type: 'string', example: 'ok' },
    service: { type: 'string', example: 'stellarAid-api' },
    version: { type: 'string', example: '0.0.1' },
    timestamp: {
      type: 'string',
      format: 'date-time',
      example: '2026-01-01T00:00:00.000Z',
    },
  };
  if (checks.length > 0) {
    properties.checks = {
      type: 'object',
      required: checks,
      properties: Object.fromEntries(
        checks.map((name) => [
          name,
          { type: 'string', example: 'not-configured' },
        ]),
      ),
    };
  }
  return { type: 'object', required: Object.keys(properties), properties };
}
