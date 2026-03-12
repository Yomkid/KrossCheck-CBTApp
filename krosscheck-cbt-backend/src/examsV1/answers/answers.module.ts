import { Module } from '@nestjs/common';
import { AnswersService } from './answers.service';
import { AnswersController } from './answers.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditLogsModule } from '../../audit-logs/audit-logs.module';
import { PublicAnswersController } from './answers.controller';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  providers: [AnswersService],
  controllers: [AnswersController, PublicAnswersController],
  exports: [AnswersService],
})
export class AnswersModule {}
