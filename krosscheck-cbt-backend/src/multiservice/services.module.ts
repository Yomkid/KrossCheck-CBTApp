// src/services/services.module.ts
import { Module } from '@nestjs/common'
import { ServicesService } from './services.service'
import { ServicesController } from './services.controller'
import { PrismaService } from '../prisma/prisma.service'
import { WalletModule } from '../wallet/wallet.module' // ✅ Import WalletModule
import { AggregatorRegistry } from '../aggregators/aggregator.registry'
import { VTPassModule } from '../aggregators/vtpass/vtpass.module'
import { MailModule } from 'src/mail/mail.module'
import { AgentModule } from '../agent/agent.module'; // ✅ Add this
import { BullModule } from '@nestjs/bull'

@Module({
  imports: [
    WalletModule,  // ✅ Import the entire module
    VTPassModule,
    MailModule,
    AgentModule, // ✅ Add this
    BullModule.registerQueue({
      name: 'pin-processing',
    }),
  ],
  controllers: [ServicesController],
  providers: [
    ServicesService,
    PrismaService,
    AggregatorRegistry,
    // ❌ REMOVE WalletService from here - it's already in WalletModule
  ],
  exports: [ServicesService],
})
export class ServicesModule { }