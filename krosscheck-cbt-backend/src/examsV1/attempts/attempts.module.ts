import { Module } from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { AttemptsController, PublicAttemptsController } from './attempts.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';


@Module({
  imports: [PrismaModule, AuditLogsModule],
  providers: [AttemptsService],
  controllers: [AttemptsController, PublicAttemptsController],
  exports: [AttemptsService],
})
export class AttemptsModule {}
