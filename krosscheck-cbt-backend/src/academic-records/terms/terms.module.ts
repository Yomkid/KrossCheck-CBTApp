import { Module } from '@nestjs/common';
import { TermsController } from './terms.controller';
import { TermsService } from './terms.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
  controllers: [TermsController],
  providers: [TermsService],
  imports: [PrismaModule, AuditLogsModule],
  exports: [TermsService], // exported so Scores, Results can use resolveTerm() + getActiveTerm()
})
export class TermsModule {}