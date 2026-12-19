import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import {
  RateLimitGuard,
  TimeoutInterceptor,
} from './common/security/request-protection';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AdminModule } from './modules/admin/admin.module';
import { MediaModule } from './modules/media/media.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { InfraModule } from './common/infra/infra.module';
import { VersionController } from './common/http/app-http.extras';
import { AuthModule } from './modules/auth/auth.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { DonationsModule } from './modules/donations/donations.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MetricsModule } from './metrics/metrics.module';

@Module({
  imports: [
    AdminModule,
    MediaModule,
    AnalyticsModule,
    InfraModule,
    AuthModule,
    CampaignsModule,
    DonationsModule,
    NotificationsModule,
    MetricsModule,
  ],
  controllers: [AppController, VersionController],
  providers: [
    AppService,
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
})
export class AppModule {}
