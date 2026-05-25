import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { CourseCategoriesService } from './course-categories.service';
import { CourseCategoriesController } from './course-categories.controller';
import { PublicCourseCategoriesController } from './course-categories.public.controller';

@Module({
  imports: [PrismaModule],
  controllers: [CourseCategoriesController, PublicCourseCategoriesController],
  providers: [CourseCategoriesService],
  exports: [CourseCategoriesService],
})
export class CourseCategoriesModule {}