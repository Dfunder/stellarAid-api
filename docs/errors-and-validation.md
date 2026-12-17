# Error responses and validation

## Error envelope

Every API error includes the HTTP status, a stable machine-readable code, a human-readable message, the request ID, request path, and timestamp:

```json
{
  "statusCode": 400,
  "code": "BAD_REQUEST",
  "message": "Password must contain at least 8 characters.",
  "requestId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "path": "/api/v1/auth/password-reset/confirm",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

`requestId` matches the `X-Request-Id` response header so clients can correlate an error with server logs. If the client sends an `X-Request-Id` request header, that value is propagated and returned; otherwise the API generates one.

## Stable codes

| HTTP status | Code                     |
| ----------- | ------------------------ |
| 400         | `BAD_REQUEST`            |
| 401         | `UNAUTHORIZED`           |
| 403         | `FORBIDDEN`              |
| 404         | `NOT_FOUND`              |
| 405         | `METHOD_NOT_ALLOWED`     |
| 406         | `NOT_ACCEPTABLE`         |
| 409         | `CONFLICT`               |
| 413         | `PAYLOAD_TOO_LARGE`      |
| 415         | `UNSUPPORTED_MEDIA_TYPE` |
| 500         | `INTERNAL_SERVER_ERROR`  |

Keep code values stable. Change or add a code deliberately and document it. Do not use localized text as a code.

## Request content type

For mutation requests (`POST`, `PUT`, `PATCH`) that include a body, the API requires
an `application/json` (or `+json`) `Content-Type`. Requests with a declared JSON body
and a missing/unsupported content type return `415 UNSUPPORTED_MEDIA_TYPE`.
Empty-body mutations with no content type are allowed; chunked requests are treated as
having a body and must declare a JSON content type.

## Validation conventions

DTO validation decorators should contain clear, actionable messages that describe what the user must provide:

```ts
import { IsString, MinLength } from 'class-validator';

export class ConfirmPasswordResetDto {
  @IsString({ message: 'Enter a valid password reset token.' })
  token!: string;

  @MinLength(8, { message: 'Password must contain at least 8 characters.' })
  @IsString({ message: 'Enter a valid password.' })
  password!: string;
}
```

Guidelines:

- lead with the required action (`Enter`, `Choose`, `Use`), not implementation details;
- identify the field or value being corrected;
- avoid URLs, internal names, stack traces, or database terms;
- keep wording consistent for the same constraint;
- use `whitelist: true` and `forbidNonWhitelisted: true` through the global validation pipe;
- return `400 BAD_REQUEST` for validation failures;
- keep stable JSON keys and HTTP statuses separate from localized text.

## Ownership checks

[`assertOwner`](../src/common/db/ownership.ts) answers both a missing row and another user's row with **404** `Resource not found`, never 403, so callers cannot probe which ids exist. Use 403 only where the caller may already know the resource exists but lacks a role.
