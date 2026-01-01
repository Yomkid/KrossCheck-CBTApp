// src/aggregators/vtpass/vtpass.module.ts
import { Module } from '@nestjs/common'
import { VTPassService } from './vtpass.service'
import { VTPassSyncService } from './vtpass-sync.service'  // Add this
import { VtpassJambProvider } from './providers/jamb.provider'
import { VtpassWaecProvider } from './providers/waec.provider'
import { VtpassNecoProvider } from './providers/neco.provider'

@Module({
  providers: [
    VTPassService,
    VTPassSyncService,  // Add this
    VtpassJambProvider,
    VtpassWaecProvider,
    VtpassNecoProvider,
  ],
  exports: [
    VTPassService,
    VTPassSyncService,  // Add this
    VtpassJambProvider,
    VtpassWaecProvider,
    VtpassNecoProvider,
  ],
})
export class VTPassModule {}