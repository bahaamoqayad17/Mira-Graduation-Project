import { Module } from '@nestjs/common';
import { AdminBookingsModule } from './bookings/admin-bookings.module';
import { AdminBusinessesModule } from './businesses/admin-businesses.module';
import { AdminConversationsModule } from './conversations/admin-conversations.module';
import { AdminMiraModule } from './mira/admin-mira.module';
import { AdminOverviewModule } from './overview/admin-overview.module';
import { AdminProvidersModule } from './providers/admin-providers.module';
import { AdminGuestsModule } from './guests/admin-guests.module';
import { AdminMessagingModule } from './messaging/admin-messaging.module';
import { AdminHealthModule } from './health/admin-health.module';
import { AdminRevenueModule } from './revenue/admin-revenue.module';
import { AdminBillingModule } from './billing/admin-billing.module';
import { AdminSupportModule } from './support/admin-support.module';
import { AdminFeedbackModule } from './feedback/admin-feedback.module';
import { AdminAuditLogsModule } from './audit-logs/admin-audit-logs.module';
import { AdminSettingsModule } from './settings/admin-settings.module';
import { AdminSearchModule } from './search/admin-search.module';
import { AdminMiraCentralModule } from './mira-central/admin-mira-central.module';

@Module({
  imports: [
    AdminHealthModule,
    AdminBookingsModule,
    AdminBusinessesModule,
    AdminConversationsModule,
    AdminMiraModule,
    AdminOverviewModule,
    AdminProvidersModule,
    AdminGuestsModule,
    AdminMessagingModule,
    AdminRevenueModule,
    AdminBillingModule,
    AdminSupportModule,
    AdminFeedbackModule,
    AdminAuditLogsModule,
    AdminSettingsModule,
    AdminSearchModule,
    AdminMiraCentralModule,
  ],
})
export class AdminModule {}
