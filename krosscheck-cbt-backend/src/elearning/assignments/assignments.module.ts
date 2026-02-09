import { Module } from '@nestjs/common';
import { AssignmentController } from './assignments.controller';
import { AssignmentService } from './assignments.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [AssignmentController],
  providers: [AssignmentService],
  exports: [AssignmentService],
})
export class AssignmentsModule {}