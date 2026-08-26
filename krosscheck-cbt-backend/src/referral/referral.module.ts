import { Module } from '@nestjs/common';

import { ReferralService } from './referral.service';

import { PrismaModule } from 'src/prisma/prisma.module';
import { WalletModule } from 'src/wallet/wallet.module';

@Module({
  imports: [
    PrismaModule,
    WalletModule,
  ],
  providers: [
    ReferralService,
  ],
  exports: [
    ReferralService,
  ],
})
export class ReferralModule {}