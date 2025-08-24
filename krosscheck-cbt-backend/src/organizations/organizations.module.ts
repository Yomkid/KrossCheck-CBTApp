import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { OrganizationInvitationsController } from './invitations/invitations.controller';
import { OrganizationInvitationsService } from './invitations/invitations.service';
import { MembersController } from './memberships/members.controller';
import { MembershipsService } from './memberships/memberships.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [PrismaModule, AuditLogsModule, MailModule],
  controllers: [OrganizationsController, OrganizationInvitationsController, MembersController],
  providers: [OrganizationsService, OrganizationInvitationsService, MembershipsService],
  exports: [OrganizationsService, OrganizationInvitationsService, MembershipsService],
})
export class OrganizationsModule {}
