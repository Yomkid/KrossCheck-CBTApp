import { Module } from '@nestjs/common';
import { QuestionsController, PublicQuestionsController } from './questions.controller';
import { QuestionsService } from './questions.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';
import { UploadsModule } from '../../uploads/uploads.module';
import { PdfGeneratorService } from '../../services/pdf-generator.service';


@Module({
  imports: [PrismaModule, AuditLogsModule, UploadsModule],
  controllers: [QuestionsController, PublicQuestionsController],
  providers: [QuestionsService, PdfGeneratorService],
  exports: [QuestionsService],
})
export class QuestionsModule {}
