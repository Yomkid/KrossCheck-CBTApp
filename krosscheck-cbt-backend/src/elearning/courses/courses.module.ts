import { Module } from '@nestjs/common';
import { CourseController, PublicCoursesController } from './courses.controller';
import { CourseService } from './courses.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { CourseReviewsService } from './reviews.service';
import { WalletModule } from '../../wallet/wallet.module';


@Module({
  imports: [PrismaModule,  WalletModule],
  controllers: [CourseController, PublicCoursesController],
  providers: [CourseService, CourseReviewsService],
  exports: [CourseService],
})
export class CoursesModule {}