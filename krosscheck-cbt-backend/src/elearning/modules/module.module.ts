import { Module } from '@nestjs/common';
import { ModuleController, PublicModuleController } from './module.controller';
import { ModuleService } from './module.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ModuleController,  PublicModuleController,],
  providers: [ModuleService],
  exports: [ModuleService],
})
export class CourseModulesModule {}