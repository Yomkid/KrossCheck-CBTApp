// /src/crosscheck/crosscheck.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SubjectsController } from './subjects/subjects.controller';
import { CoursesController } from './courses/courses.controller';
import { StatusController } from './status/status.controller';
import { SubjectsService } from './subjects/subjects.service';
import { CoursesService } from './courses/courses.service';
import { StatusService } from './status/status.service';

@Module({
  imports: [PrismaModule],
  controllers: [SubjectsController, CoursesController, StatusController],
  providers: [SubjectsService, CoursesService, StatusService],
  exports: [SubjectsService, CoursesService],
})
export class CrossCheckModule {}