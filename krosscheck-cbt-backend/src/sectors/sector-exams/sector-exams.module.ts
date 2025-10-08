import { Module } from '@nestjs/common';
import { SectorExamsService } from './sector-exams.service';
import { SectorExamsController } from './sector-exams.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [SectorExamsController],
  providers: [SectorExamsService, PrismaService],
})
export class SectorExamsModule {}
