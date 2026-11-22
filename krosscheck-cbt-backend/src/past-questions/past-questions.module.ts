import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UploadsModule } from '../uploads/uploads.module';
import {
  PastQuestionsController,
  PastQuestionsAdminController,
} from './past-questions.controller';
import { PastQuestionsService } from './past-questions.service';

@Module({
  imports: [PrismaModule, UploadsModule],
  controllers: [PastQuestionsController, PastQuestionsAdminController],
  providers: [PastQuestionsService],
  exports: [PastQuestionsService],
})
export class PastQuestionsModule {}
