import { Module } from '@nestjs/common';
import { SubjectsController } from './subjects.controller';
import { SubjectsService } from './subjects.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
    controllers: [SubjectsController],
    providers: [SubjectsService],
    imports: [PrismaModule, AuditLogsModule],
    exports: [SubjectsService],
})
export class SubjectsModule { }