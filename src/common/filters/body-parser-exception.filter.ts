import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { errorCodeForStatus } from './error-code';
import { getRequestId } from './request-id';

interface BodyParserError {
  type?: string;
  status?: number;
  message?: string;
  limit?: number;
}

/** Fixed client-facing messages, so parser input is never reflected back (#1346). */
const MESSAGE_BY_TYPE: Record<string, string> = {
  'entity.parse.failed': 'Malformed request body.',
  'entity.verify.failed': 'Request body verification failed.',
  'request.aborted': 'Request was aborted before the body was received.',
  'request.size.invalid': 'Request body size does not match Content-Length.',
  'entity.too.large': 'Request body is too large.',
  'charset.unsupported': 'Unsupported request body charset.',
  'encoding.unsupported': 'Unsupported request body encoding.',
};

export function getBodyParserMessage(error: BodyParserError): string {
  if (error.type === 'entity.too.large' && typeof error.limit === 'number') {
    return `Request body is too large. The limit is ${error.limit} bytes.`;
  }
  return MESSAGE_BY_TYPE[error.type ?? ''] ?? 'Invalid request body.';
}

/**
 * body-parser failures carry a string `type` and an HTTP-ish `status`, but are
 * not `HttpException`s, so Nest would otherwise answer 500.
 */
export const STATUS_BY_TYPE: Record<string, number> = {
  'entity.parse.failed': HttpStatus.BAD_REQUEST,
  'entity.verify.failed': HttpStatus.BAD_REQUEST,
  'request.aborted': HttpStatus.BAD_REQUEST,
  'request.size.invalid': HttpStatus.BAD_REQUEST,
  'entity.too.large': HttpStatus.PAYLOAD_TOO_LARGE,
  'charset.unsupported': HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  'encoding.unsupported': HttpStatus.UNSUPPORTED_MEDIA_TYPE,
};

export function getBodyParserStatus(type: string): number {
  return STATUS_BY_TYPE[type] ?? HttpStatus.BAD_REQUEST;
}

export function isBodyParserError(error: unknown): error is BodyParserError {
  if (typeof error !== 'object' || error === null) return false;
  const type = (error as BodyParserError).type;
  return typeof type === 'string' && type in STATUS_BY_TYPE;
}

@Catch()
export class BodyParserExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (!isBodyParserError(exception)) {
      throw exception;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const statusCode = getBodyParserStatus(exception.type as string);
    const requestId = getRequestId(request, response);

    response.status(statusCode).json({
      statusCode,
      code: errorCodeForStatus(statusCode),
      message: getBodyParserMessage(exception),
      ...(requestId ? { requestId } : {}),
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
