import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { MenusController } from './menus.controller';
import { MenusService } from './menus.service';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsModule } from '../organizations/permissions/permissions.module'; // Add this

@Module({
  imports: [AuditLogsModule, PermissionsModule], // This provides access to AuditLogsService
  controllers: [MenusController],
  providers: [MenusService, PrismaService], // No need to list AuditLogsService here
  exports: [MenusService],
})
export class MenusModule {}