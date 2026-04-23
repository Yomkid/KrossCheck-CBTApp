import { Module } from '@nestjs/common';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
    controllers: [StudentsController],
    providers: [StudentsService],
    imports: [PrismaModule, AuditLogsModule],
    exports: [StudentsService],
})
export class StudentsModule { }