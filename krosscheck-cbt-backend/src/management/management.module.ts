import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { ManagementController } from './management.controller';
import { ManagementService } from './management.service';

@Module({
  imports: [PrismaModule],
  controllers: [ManagementController],
  providers: [
    ManagementService,
    OrgContextGuard,
    PermissionsGuard,
  ],
})
export class ManagementModule {}
