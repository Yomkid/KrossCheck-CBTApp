import { Module } from '@nestjs/common';
import { InstructorsService } from './instructors.service';
import { CourseInstructorsController, OrgMembersController } from './instructors.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [CourseInstructorsController, OrgMembersController],
  providers: [InstructorsService],
  exports: [InstructorsService],
})
export class InstructorsModule {}