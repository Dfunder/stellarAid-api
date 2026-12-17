import { BadRequestException } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsController', () => {
  const store = { record: jest.fn().mockResolvedValue(undefined) };
  const controller = new AnalyticsController(new AnalyticsService(store));

  it('records a valid event', async () => {
    const event = { type: 'user_signed_up', properties: { method: 'email' } };

    await expect(controller.ingest(event)).resolves.toEqual(event);
  });

  it('rejects an invalid event with a 400', async () => {
    await expect(
      controller.ingest({ type: 'unknown', properties: {} }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
