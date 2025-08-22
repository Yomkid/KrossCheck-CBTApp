import { Controller, Post, Body, Req, UseGuards, Param } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrganizationInvitationsService } from './invitations.service';
import { InviteUserDto } from '../dto/invite-user';
import { AcceptInviteDto } from '../dto/accept-invite';

@Controller()
export class OrganizationInvitationsController {
  constructor(private invites: OrganizationInvitationsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('orgs/:orgId/invitations')
  async invite(@Param('orgId') orgId: string, @Req() req: any, @Body() dto: InviteUserDto) {
    return this.invites.invite(orgId, req.user.id, dto, req);
  }

  @UseGuards(JwtAuthGuard)
  @Post('invitations/accept')
  async accept(@Body() dto: AcceptInviteDto, @Req() req: any) {
    return this.invites.accept(dto.token, req.user.id, req);
  }

  // optional cancel endpoint
  @UseGuards(JwtAuthGuard)
  @Post('orgs/:orgId/invitations/:id/cancel')
  async cancel(@Param('orgId') orgId: string, @Param('id') id: string, @Req() req: any) {
    return this.invites.cancelInvitation(orgId, req.user.id, id);
  }
}
