import { Module } from '@nestjs/common';
import { ResultsService } from './results.service';
import { ResultsController, PublicResultsController, MyResultsController, OrgResultsController } from './results.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  providers: [ResultsService],
  controllers: [ResultsController, PublicResultsController, MyResultsController, OrgResultsController],
})
export class ResultsModule {}
