import { Module } from '@nestjs/common';
import { AssessmentTypesController } from './assessment-types.controller';
import { AssessmentTypesService } from './assessment-types.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';

@Module({
    controllers: [AssessmentTypesController],
    providers: [AssessmentTypesService],
    imports: [PrismaModule, AuditLogsModule],
    exports: [AssessmentTypesService],
})
export class AssessmentTypesModule { }