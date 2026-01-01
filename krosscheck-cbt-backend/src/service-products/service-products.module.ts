import { Module } from '@nestjs/common'
import { ServiceProductsService } from './service-products.service'
import { ServiceProductsController } from './service-products.controller'
import { PrismaService } from '../prisma/prisma.service'
import { VTPassSyncService } from '../aggregators/vtpass/vtpass-sync.service'

@Module({
  controllers: [ServiceProductsController],
  providers: [ServiceProductsService, PrismaService, VTPassSyncService],
  exports: [ServiceProductsService],
})
export class ServiceProductsModule {}