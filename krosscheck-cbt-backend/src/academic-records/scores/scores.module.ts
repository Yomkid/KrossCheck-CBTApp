import { Module } from '@nestjs/common';
import { ScoresController } from './scores.controller';
import { ScoresService } from './scores.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
    controllers: [ScoresController],
    providers: [ScoresService],
    imports: [PrismaModule, AuditLogsModule],
    exports: [ScoresService],
})
export class ScoresModule { }