import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotImplementedException,
  Post,
} from '@nestjs/common';
import { ApiNotImplementedResponse } from '@nestjs/swagger';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

/** Typed DTO placeholder for a future on-chain donation. */
export class CreateDonationDto {
  campaignId!: string;
  amount!: string;
  assetCode?: string;
}

@Injectable()
export class DonationsService {
  create(_dto: CreateDonationDto): never {
    throw new NotImplementedException(
      'Donation tracking is not implemented yet',
    );
  }

  findAll(): never {
    throw new NotImplementedException(
      'Donation listing is not implemented yet',
    );
  }
}

@ApiTags('donations')
@Controller('donations')
export class DonationsController {
  constructor(private readonly donations: DonationsService) {}

  @Post()
  @ApiNotImplementedResponse({
    description: 'Donation tracking is not implemented yet.',
  })
  @ApiOperation({ summary: 'Create a donation' })
  @ApiResponse({
    status: 501,
    description: 'Donation tracking is not implemented yet.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        campaignId: { type: 'string' },
        amount: { type: 'string' },
        assetCode: { type: 'string' },
      },
      required: ['campaignId', 'amount'],
    },
  })
  create(@Body() dto: CreateDonationDto) {
    return this.donations.create(dto);
  }

  @Get()
  @ApiNotImplementedResponse({
    description: 'Donation listing is not implemented yet.',
  })
  @ApiOperation({ summary: 'List donations' })
  @ApiResponse({
    status: 501,
    description: 'Donation listing is not implemented yet.',
  })
  findAll() {
    return this.donations.findAll();
  }
}

@Module({
  controllers: [DonationsController],
  providers: [DonationsService],
})
export class DonationsModule {}
