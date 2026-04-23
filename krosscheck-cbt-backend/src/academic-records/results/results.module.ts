import { Module } from '@nestjs/common';
import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
    controllers: [ResultsController],
    providers: [ResultsService],
    imports: [PrismaModule, AuditLogsModule],
    exports: [ResultsService],
})
export class ResultsModule { }