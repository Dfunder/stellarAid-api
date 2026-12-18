import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotImplementedException,
  Param,
  Post,
} from '@nestjs/common';
import { ApiNotImplementedResponse } from '@nestjs/swagger';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

/** DTO skeleton; add validation decorators when the feature is built. */
export class CreateCampaignDto {
  title!: string;
  description!: string;
  goalAmount!: string;
}

@Injectable()
export class CampaignsService {
  // Placeholder methods: explicit "not implemented" until persistence lands.
  create(_dto: CreateCampaignDto): never {
    throw new NotImplementedException(
      'Campaign creation is not implemented yet',
    );
  }

  findAll(): never {
    throw new NotImplementedException(
      'Campaign listing is not implemented yet',
    );
  }

  findOne(_id: string): never {
    throw new NotImplementedException('Campaign lookup is not implemented yet');
  }
}

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Post()
  @ApiNotImplementedResponse({
    description: 'Campaign creation is not implemented yet.',
  })
  @ApiOperation({ summary: 'Create a campaign' })
  @ApiResponse({
    status: 501,
    description: 'Campaign creation is not implemented yet.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        goalAmount: { type: 'string' },
      },
      required: ['title', 'description', 'goalAmount'],
    },
  })
  create(@Body() dto: CreateCampaignDto) {
    return this.campaigns.create(dto);
  }

  @Get()
  @ApiNotImplementedResponse({
    description: 'Campaign listing is not implemented yet.',
  })
  @ApiOperation({ summary: 'List campaigns' })
  @ApiResponse({
    status: 501,
    description: 'Campaign listing is not implemented yet.',
  })
  findAll() {
    return this.campaigns.findAll();
  }

  @Get(':id')
  @ApiNotImplementedResponse({
    description: 'Campaign lookup is not implemented yet.',
  })
  @ApiOperation({ summary: 'Get a campaign' })
  @ApiResponse({
    status: 501,
    description: 'Campaign lookup is not implemented yet.',
  })
  @ApiParam({ name: 'id', description: 'Campaign id' })
  findOne(@Param('id') id: string) {
    return this.campaigns.findOne(id);
  }
}

@Module({
  controllers: [CampaignsController],
  providers: [CampaignsService],
})
export class CampaignsModule {}
