import { Module } from '@nestjs/common';
import { EnrollmentsController } from './enrollments.controller';
import { EnrollmentsService } from './enrollments.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
    controllers: [EnrollmentsController],
    providers: [EnrollmentsService],
    imports: [PrismaModule, AuditLogsModule],
    exports: [EnrollmentsService],
})
export class EnrollmentsModule { }