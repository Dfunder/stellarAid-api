import {
  ExecutionContext,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { AdminAuditService } from './admin-audit.service';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

describe('admin audit', () => {
  it('returns a record with all fields', () => {
    const record = new AdminAuditService().record({
      actor: 'a',
      action: 'b',
      target: 'c',
      requestId: 'r',
    });

    expect(record).toEqual({
      actor: 'a',
      action: 'b',
      target: 'c',
      requestId: 'r',
      timestamp: expect.any(String) as string,
    });
  });

  it('keeps analytics as an unaudited placeholder', () => {
    const audit = new AdminAuditService();
    const spy = jest.spyOn(audit, 'record');
    const controller = new AdminController(new AdminService());

    expect(() => controller.getAnalytics()).toThrow(NotImplementedException);
    expect(spy).not.toHaveBeenCalled();
  });

  it('audits denied access', () => {
    const audit = new AdminAuditService();
    const spy = jest.spyOn(audit, 'record');
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          path: '/api/v1/admin/analytics',
          headers: { 'x-request-id': 'r2' },
        }),
      }),
    } as unknown as ExecutionContext;

    expect(() => new AdminAuthGuard(audit).canActivate(context)).toThrow(
      UnauthorizedException,
    );
    expect(spy).toHaveBeenCalledWith({
      actor: 'anonymous',
      action: 'admin.access_denied',
      target: 'GET /api/v1/admin/analytics',
      requestId: 'r2',
    });
  });
});
