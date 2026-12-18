import { Controller, Get, Headers, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotImplementedResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiStandardErrors } from '../../common/swagger/api-error-responses';
import { AdminAuditService } from './admin-audit.service';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminService } from './admin.service';

@ApiTags('admin')
@ApiStandardErrors()
@ApiBearerAuth()
@UseGuards(AdminAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly audit: AdminAuditService,
  ) {}

  @Get('analytics')
  @ApiOperation({ summary: 'Get platform analytics (not implemented)' })
  @ApiUnauthorizedResponse({
    description: 'Admin authentication and authorization are not configured.',
  })
  @ApiNotImplementedResponse({
    description: 'Analytics are not implemented yet.',
  })
  getAnalytics(@Headers('x-request-id') requestId?: string): never {
    // TODO: use the authenticated admin's id once authentication exists.
    this.audit.record({
      actor: 'unauthenticated',
      action: 'admin.analytics.read',
      target: 'analytics',
      requestId,
    });
    return this.adminService.getAnalytics();
  }
}
