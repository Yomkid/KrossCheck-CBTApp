import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { MenusController } from './menus.controller';
import { MenusService } from './menus.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [MenusController],
  imports: [AuditLogsModule], // 👈 add here
  providers: [MenusService, PrismaService],
  exports: [MenusService]
})
export class MenusModule {}
