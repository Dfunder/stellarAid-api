import { Module } from '@nestjs/common';
import { AdminAuditService } from './admin-audit.service';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { InternalStatusController } from './internal-status.controller';

@Module({
  controllers: [AdminController, InternalStatusController],
  providers: [AdminAuditService, AdminAuthGuard, AdminService],
})
export class AdminModule {}
