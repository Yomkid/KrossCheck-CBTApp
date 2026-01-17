// src/aggregators/vtpass/vtpass.module.ts
import { Module } from '@nestjs/common'
import { VTPassService } from './vtpass.service'
import { VTPassSyncService } from './vtpass-sync.service'  // Add this
import { VtpassJambProvider } from './providers/jamb.provider'
import { VtpassWaecProvider } from './providers/waec.provider'
import { VtpassNecoProvider } from './providers/neco.provider'
import { VtpassWaecRegistrationProvider } from './providers/waec-registration.provider'

@Module({
  providers: [
    VTPassService,
    VTPassSyncService,  // Add this
    VtpassJambProvider,
    VtpassWaecProvider,
    VtpassNecoProvider,
    VtpassWaecRegistrationProvider,
  ],
  exports: [
    VTPassService,
    VTPassSyncService,  // Add this
    VtpassJambProvider,
    VtpassWaecProvider,
    VtpassNecoProvider,
    VtpassWaecRegistrationProvider,
  ],
})
export class VTPassModule {}