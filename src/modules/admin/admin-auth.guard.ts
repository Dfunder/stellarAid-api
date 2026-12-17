import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminAuditService } from './admin-audit.service';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly audit: AdminAuditService) {}

  canActivate(context: ExecutionContext): never {
    const request = context.switchToHttp().getRequest<Request>();
    const requestId = request.headers['x-request-id'];
    // The guard runs before any handler, so denied attempts are audited here.
    this.audit.record({
      actor: 'anonymous',
      action: 'admin.access_denied',
      target: `${request.method} ${request.path}`,
      requestId: typeof requestId === 'string' ? requestId : undefined,
    });
    throw new UnauthorizedException(
      'Admin access is unavailable until authentication and authorization are configured.',
    );
  }
}
