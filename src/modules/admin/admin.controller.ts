import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotImplementedResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminService } from './admin.service';
import { ApiStandardErrors } from '../../common/swagger/api-error-responses';

@ApiTags('admin')
@ApiStandardErrors()
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('analytics')
  @ApiOperation({ summary: 'Get platform analytics (not implemented)' })
  @ApiUnauthorizedResponse({
    description: 'Admin authentication and authorization are not configured.',
  })
  @ApiNotImplementedResponse({
    description: 'Analytics are not implemented yet.',
  })
  getAnalytics(): never {
    // Add success-path auditing when an authenticated admin implementation exists.
    return this.adminService.getAnalytics();
  }
}
