// ============================================
// LESSONS MODULE - Complete
// src/elearning/lessons/lessons.module.ts
// ============================================

import { Module } from '@nestjs/common';
import { LessonController, PublicLessonController } from './lessons.controller';
import { LessonService } from './lessons.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [LessonController, PublicLessonController],
  providers: [LessonService],
  exports: [LessonService],
})
export class LessonsModule {}