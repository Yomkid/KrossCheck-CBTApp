import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { EnrollmentController, MyEnrollmentsController } from './enrollments.controller';
import { EnrollmentService } from './enrollments.service';

@Module({
  imports: [PrismaModule],
  controllers: [EnrollmentController, MyEnrollmentsController],
  providers: [EnrollmentService],
  exports: [EnrollmentService],
})
export class EnrollmentsModule {}