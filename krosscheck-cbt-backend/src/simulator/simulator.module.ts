import { Module } from '@nestjs/common';
import { SimulatorService } from './simulator.service';
import { SimulatorController } from './simulator.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SimulatorAdminModule } from './admin/admin.module';  // Add this
import { AuditLogsModule } from 'src/audit-logs/audit-logs.module';
import { CertificateService } from './certificate.service';

@Module({
  imports: [PrismaModule, AuditLogsModule, SimulatorAdminModule],
  controllers: [SimulatorController],
  providers: [SimulatorService, CertificateService],
  exports: [SimulatorService, CertificateService],
})
export class SimulatorModule {}
