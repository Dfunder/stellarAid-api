import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

/** OpenAPI schema for the `{ statusCode, code, message, ... }` error envelope. */
export function errorEnvelopeSchema(statusCode: number, code: string, message: string): SchemaObject {
  return {
    type: 'object',
    required: ['statusCode', 'code', 'message', 'path', 'timestamp'],
    properties: {
      statusCode: { type: 'integer', example: statusCode },
      code: { type: 'string', example: code },
      message: { type: 'string', example: message },
      requestId: { type: 'string', example: 'b3f1c2d4-0000-4000-8000-000000000000' },
      details: {
        type: 'array',
        items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } },
      },
      path: { type: 'string', example: '/api/v1/version' },
      timestamp: { type: 'string', format: 'date-time', example: '2026-01-01T00:00:00.000Z' },
    },
  };
}

export const ApiBadRequestError = () =>
  ApiBadRequestResponse({ description: 'Invalid request.', schema: errorEnvelopeSchema(400, 'BAD_REQUEST', 'Invalid request body') });
export const ApiUnauthorizedError = () =>
  ApiUnauthorizedResponse({ description: 'Missing or invalid credentials.', schema: errorEnvelopeSchema(401, 'UNAUTHORIZED', 'Unauthorized') });
export const ApiTooManyRequestsError = () =>
  ApiTooManyRequestsResponse({ description: 'Rate limit exceeded.', schema: errorEnvelopeSchema(429, 'TOO_MANY_REQUESTS', 'Too many requests') });
export const ApiInternalServerError = () =>
  ApiInternalServerErrorResponse({ description: 'Unexpected server error.', schema: errorEnvelopeSchema(500, 'INTERNAL_SERVER_ERROR', 'Internal server error') });

/** Documents the common 400/401/429/500 error responses on a controller or route. */
export const ApiStandardErrors = () =>
  applyDecorators(ApiBadRequestError(), ApiUnauthorizedError(), ApiTooManyRequestsError(), ApiInternalServerError());
