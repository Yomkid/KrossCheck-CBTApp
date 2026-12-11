import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common';
// import { SentryModule } from './sentry/sentry.module';
import { SentryModule } from '@sentry/nestjs/setup';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SessionsModule } from './sessions/sessions.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { ContentModule } from './content/content.module';
import { ExamsModule } from './exams/exams.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { BillingModule } from './billing/billing.module';
import { PlansModule } from './billing/plans/plans.module';
import { SubscriptionsModule } from './billing/subscriptions/subscriptions.module';
import { InvoicesModule } from './billing/invoices/invoices.module';
import { PaymentsModule } from './billing/payments/payments.module';
import { TransactionsModule } from './billing/transactions/transactions.module';
import { PrismaModule } from './prisma/prisma.module';
import { RolesModule } from './organizations/roles/roles.module';  // ðŸ‘ˆ Add this
import { PermissionsModule } from './organizations/permissions/permissions.module';
import { MenusModule } from './menus/menus.module';
import { UploadsModule } from './uploads/uploads.module';
import { SectorsModule } from './sectors/sectors.module';
import { SectorExamsModule } from './sectors/sector-exams/sector-exams.module';
import { CrossCheckModule } from './crosscheck/crosscheck.module';
import { FeedbackModule } from './feedback/feedback.module';
import { WalletModule } from './wallet/wallet.module';
import { ReportsModule } from './reports/reports.module';
import { ServicesModule } from './multiservice/services.module';
import { VTPassModule } from './aggregators/vtpass/vtpass.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
// import { WalletWebhookModule } from './wallet/webhook/wallet-webhook.module';
import { WebhookModule } from './webhook/webhook.module';
import { ServiceProductsModule } from './service-products/service-products.module';
import { SimulatorModule } from './simulator/simulator.module';
import { AgentModule } from './agent/agent.module';
import { ElearningModule } from './elearning/elearning.module';

import { ActivitiesModule } from './activities/activities.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ManagementModule } from './management/management.module';

import { UnifiedNotificationsModule } from './unifiednotification/notifications.module';
import { AcademicRecordsModule } from './academic-records/academic-records.module';
import { ProjecthubModule } from './projecthub/projecthub.module';
import { AdminWalletModule } from './projecthub/admin-wallet/admin-wallet.module';
import { EntitlementsModule } from './entitlements/entitlements.module';
import { ReferralModule } from './referral/referral.module';
import { PastQuestionsModule } from './past-questions/past-questions.module';

import { SubscriptionProductsModule } from './billing/subscriptions/subscription-products/subscription-products.module';

@Module({
  imports: [
    // ðŸ‘‡ This makes http://localhost:5000/uploads/* serve static files
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    AuthModule,
    UsersModule,
    SessionsModule,
    OrganizationsModule,
    ContentModule,
    ExamsModule,
    NotificationsModule,
    AuditLogsModule,
    BillingModule,
    PlansModule,
    SubscriptionsModule,
    InvoicesModule,
    PaymentsModule,
    PrismaModule,
    RolesModule,
    PermissionsModule,
    MenusModule,
    UploadsModule,
    SectorsModule,
    SectorExamsModule,
    TransactionsModule,
    CrossCheckModule,
    FeedbackModule,
    WalletModule,
    ReportsModule,
    ServicesModule,
    VTPassModule,
    // WalletWebhookModule,
    WebhookModule,
    ServiceProductsModule,
    SimulatorModule,
    AgentModule,
    SentryModule.forRoot(),
    ElearningModule,


    AnalyticsModule,
    DashboardModule,
    ManagementModule,
    ActivitiesModule,

    UnifiedNotificationsModule,
    AcademicRecordsModule,
    ProjecthubModule,

    AdminWalletModule,
    EntitlementsModule,
    ReferralModule,
    SubscriptionProductsModule,
    PastQuestionsModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    AppService
  ],
})
export class AppModule { }

