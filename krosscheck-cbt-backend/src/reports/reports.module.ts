import { Module } from '@nestjs/common'
import { ReportsService } from './reports.service'
import { ReportsController } from './reports.controller'
import { WalletModule } from '../wallet/wallet.module'
import { UsersModule } from '../users/users.module'

@Module({
  imports: [WalletModule, UsersModule],
  providers: [ReportsService],
  controllers: [ReportsController],
  exports: [ReportsService],
})
export class ReportsModule {}
