import { Module } from '@nestjs/common';
import { CourseController, PublicCoursesController } from './courses.controller';
import { CourseService } from './courses.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { CourseReviewsService } from './reviews.service';


@Module({
  imports: [PrismaModule],
  controllers: [CourseController, PublicCoursesController],
  providers: [CourseService, CourseReviewsService],
  exports: [CourseService],
})
export class CoursesModule {}