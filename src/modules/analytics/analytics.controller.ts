import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { AnalyticsEventDto } from './analytics-event.dto';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Post('events')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Ingest one analytics event (internal use)' })
  @ApiAcceptedResponse({ description: 'The event was validated and recorded.' })
  @ApiBadRequestResponse({ description: 'The event payload is invalid.' })
  @ApiTooManyRequestsResponse({ description: 'Rate limit exceeded.' })
  @ApiServiceUnavailableResponse({
    description: 'No analytics event store is configured.',
  })
  ingest(@Body() event: AnalyticsEventDto) {
    return this.analytics.ingest({
      type: event.type,
      properties: event.properties,
    });
  }
}
