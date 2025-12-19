import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common';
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
import { RolesModule } from './organizations/roles/roles.module';  // 👈 Add this
import { PermissionsModule } from './organizations/permissions/permissions.module';
import { MenusModule } from './menus/menus.module';
import { UploadsModule } from './uploads/uploads.module';
import { SectorsModule } from './sectors/sectors.module';
import { SectorExamsModule } from './sectors/sector-exams/sector-exams.module';
import { CrossCheckModule } from './crosscheck/crosscheck.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

@Module({
  imports: [
    // 👇 This makes http://localhost:5000/uploads/* serve static files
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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
