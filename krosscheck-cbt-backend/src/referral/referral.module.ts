import { Module } from '@nestjs/common';

import { ReferralService } from './referral.service';
import { ReferralController } from './referral.controller';

import { PrismaModule } from 'src/prisma/prisma.module';
import { WalletModule } from 'src/wallet/wallet.module';

@Module({
  imports: [
    PrismaModule,
    WalletModule,
  ],
  controllers: [
    ReferralController,
  ],
  providers: [
    ReferralService,
  ],
  exports: [
    ReferralService,
  ],
})
export class ReferralModule {}