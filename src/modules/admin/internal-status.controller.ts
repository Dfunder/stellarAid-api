import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/security/request-protection';

/**
 * Reference pattern for machine-to-machine (internal) endpoints.
 *
 * Apply `@UseGuards(ApiKeyGuard)` at the controller level so every route added here
 * is protected by default, and `@ApiSecurity('api-key')` so Swagger documents the
 * `x-api-key` header. Callers send `x-api-key: <API_KEY>`; when API_KEY is unset the
 * guard fails closed (401). See docs/security.md, "Internal endpoints and API keys".
 */
@ApiTags('internal')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('internal')
export class InternalStatusController {
  @Get('status')
  @ApiOperation({ summary: 'Internal status check (requires x-api-key)' })
  @ApiOkResponse({ description: 'The API key was accepted.' })
  @ApiUnauthorizedResponse({ description: 'Invalid or missing API key.' })
  status(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
