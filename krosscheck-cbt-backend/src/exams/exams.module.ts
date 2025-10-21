import { Module } from '@nestjs/common';
import { ExamsController, PublicExamsController } from './exams.controller';
import { ExamsService } from './exams.service';
import { QuestionsModule } from './questions/questions.module';
import { ExamQuestionsModule } from './exam-questions/exam-questions.module';
import { AttemptsModule } from './attempts/attempts.module';
import { AnswersModule } from './answers/answers.module';
import { ResultsModule } from './results/results.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  controllers: [ExamsController, PublicExamsController],
  providers: [ExamsService],
  imports: [QuestionsModule, ExamQuestionsModule, AttemptsModule, AnswersModule, ResultsModule, PrismaModule, AuditLogsModule],
  exports: [ExamsService]
})
export class ExamsModule { }



