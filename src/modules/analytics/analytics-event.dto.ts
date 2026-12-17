import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsString } from 'class-validator';

/** Outer shape only; the per-type rules live in analytics.schemas.ts. */
export class AnalyticsEventDto {
  @ApiProperty({
    enum: [
      'user_signed_up',
      'campaign_created',
      'campaign_viewed',
      'donation_created',
      'donation_completed',
    ],
  })
  @IsString()
  type!: string;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  properties!: Record<string, unknown>;
}
