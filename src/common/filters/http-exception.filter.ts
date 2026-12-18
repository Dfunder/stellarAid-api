import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  BodyParserExceptionFilter,
  isBodyParserError,
} from './body-parser-exception.filter';
import { errorCodeForStatus } from './error-code';
import { getRequestId } from './request-id';

interface ValidationDetail {
  field?: string;
  message: string;
}

function normalizeValidationDetails(value: unknown): ValidationDetail[] | undefined {
  if (!Array.isArray(value)) return undefined;

  const details: ValidationDetail[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (!trimmed) continue;
      const match =
        /^property (.+) (should not exist)$/.exec(trimmed) ??
        /^([A-Za-z_$][\w$]*)\s+(.+)$/.exec(trimmed);
      if (match) {
        details.push({ field: match[1], message: match[2] });
      } else {
        details.push({ message: trimmed });
      }
      continue;
    }

    if (typeof item !== 'object' || item === null) continue;
    const entry = item as Record<string, unknown>;
    const rawField =
      typeof entry.field === 'string'
        ? entry.field
        : typeof entry.property === 'string'
          ? entry.property
          : undefined;
    const field = rawField && rawField.length > 0 ? rawField : undefined;

    if (typeof entry.message === 'string' && entry.message.trim().length > 0) {
      details.push({
        ...(field ? { field } : {}),
        message: entry.message,
      });
      continue;
    }

    if (typeof entry.constraints === 'object' && entry.constraints !== null) {
      for (const constraint of Object.values(
        entry.constraints as Record<string, unknown>,
      )) {
        if (typeof constraint === 'string' && constraint.trim().length > 0) {
          details.push({
            ...(field ? { field } : {}),
            message: constraint,
          });
        }
      }
    }
  }

  return details.length > 0 ? details : undefined;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    // This catch-all runs first, so hand body-parser errors (e.g. 413) on.
    if (isBodyParserError(exception)) {
      new BodyParserExceptionFilter().catch(exception, host);
      return;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const responseMessage =
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
        ? (exceptionResponse as { message: unknown }).message
        : exception instanceof HttpException
          ? exception.message
          : 'Internal server error';
    const message = Array.isArray(responseMessage)
      ? responseMessage.join('; ')
      : String(responseMessage);
    const requestId = getRequestId(request, response);
    const explicitDetails =
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'details' in exceptionResponse
        ? (exceptionResponse as { details: unknown }).details
        : undefined;
    const details =
      status === HttpStatus.BAD_REQUEST
        ? normalizeValidationDetails(explicitDetails ?? responseMessage)
        : undefined;

    response.status(status).json({
      statusCode: status,
      code: errorCodeForStatus(status),
      message,
      ...(requestId ? { requestId } : {}),
      ...(details ? { details } : {}),
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
