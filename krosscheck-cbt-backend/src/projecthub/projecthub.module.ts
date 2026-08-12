import { Module } from '@nestjs/common';
import { ProjecthubController } from './projecthub.controller';
import { ProjecthubService } from './projecthub.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuditLogsModule } from 'src/audit-logs/audit-logs.module';
import { ScheduleModule } from '@nestjs/schedule';
import { WalletModule } from '../wallet/wallet.module';        // ✅ Import WalletModule
import { PaystackModule } from '../wallet/payment-gateways/paystack.module';  // ✅ Import PaystackModule
import { MailModule } from '../mail/mail.module';              // ✅ Import MailModule
import { AdminWalletModule } from './admin-wallet/admin-wallet.module'; // ✅ Import AdminWalletModule
import { EntitlementsModule } from 'src/entitlements/entitlements.module';

@Module({
    imports: [
        PrismaModule,
        AuditLogsModule,
        ScheduleModule.forRoot(),
        WalletModule,        // ✅ Provides WalletService
        PaystackModule,      // ✅ Provides PaystackService
        MailModule,          // ✅ Provides MailService
        AdminWalletModule,   // ✅ Provides AdminWalletService
        EntitlementsModule,
    ],
    controllers: [ProjecthubController],
    providers: [ProjecthubService],
    exports: [ProjecthubService],
})
export class ProjecthubModule { }
