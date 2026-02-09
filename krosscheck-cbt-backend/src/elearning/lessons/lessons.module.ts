// ============================================
// LESSONS MODULE - Complete
// src/elearning/lessons/lessons.module.ts
// ============================================

import { Module } from '@nestjs/common';
import { LessonController } from './lessons.controller';
import { LessonService } from './lessons.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [LessonController],
  providers: [LessonService],
  exports: [LessonService],
})
export class LessonsModule {}