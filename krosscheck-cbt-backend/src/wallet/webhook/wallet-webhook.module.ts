import { Module } from '@nestjs/common';
import { WalletWebhookController } from './wallet-webhook.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { WalletModule } from '../wallet.module';
import { ServicesModule } from '../../multiservice/services.module'; // ✅ Add this

@Module({
    imports: [
        WalletModule,
        ServicesModule, // ✅ Import ServicesModule to get ServicesService
    ],
    controllers: [WalletWebhookController],
    providers: [
        PrismaService,
        // ❌ REMOVE WalletService - it's already in WalletModule
    ],
})
export class WalletWebhookModule { }