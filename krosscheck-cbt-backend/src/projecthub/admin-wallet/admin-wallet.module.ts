// /src/admin-wallet/admin-wallet.module.ts

import { Module } from '@nestjs/common';
import { AdminWalletService } from './admin-wallet.service';
import { AdminWalletController } from './admin-wallet.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { WalletModule } from '../../wallet/wallet.module';
import { MailModule } from '../../mail/mail.module';

@Module({
  imports: [PrismaModule, WalletModule, MailModule],
  providers: [AdminWalletService],
  controllers: [AdminWalletController],
  exports: [AdminWalletService],
})
export class AdminWalletModule {}