import { Module } from '@nestjs/common';
import { ResultsService } from './results.service';
import { ResultsController, PublicResultsController } from './results.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  providers: [ResultsService],
  controllers: [ResultsController, PublicResultsController ],
})
export class ResultsModule {}
