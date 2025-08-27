import {
  Controller,
  Post,
  Body,
  Req,
  UseGuards,
  Param,
  Get,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrganizationInvitationsService } from './invitations.service';
import { InviteUserDto } from '../dto/invite-user';
import { AcceptInviteDto } from '../dto/accept-invite';

@Controller('orgs')
export class OrganizationInvitationsController {
  constructor(private invites: OrganizationInvitationsService) {}

  /** Invite user */
  @UseGuards(JwtAuthGuard)
  @Post(':orgId/invitations')
  async invite(
    @Param('orgId') orgId: string,
    @Req() req: any,
    @Body() dto: InviteUserDto,
  ) {
    return this.invites.invite(orgId, req.user.id, dto, req);
  }

  /** Accept invitation */
@UseGuards(JwtAuthGuard)
@Post('invitations/accept')
async accept(@Body() dto: AcceptInviteDto, @Req() req: any) {
  return this.invites.accept(dto.token, req.user.id, req);
}

/** Cancel invitation */
@UseGuards(JwtAuthGuard)
@Post('invitations/:id/cancel')
async cancel(
  @Param('id') id: string,
  @Req() req: any,
) {
  return this.invites.cancelInvitationById(id, req.user.id);
}


  /** List invitations for an org */
  @UseGuards(JwtAuthGuard)
  @Get(':orgId/invitations')
  async list(@Param('orgId') orgId: string, @Req() req: any) {
    return this.invites.list(orgId, req.user.id);
  }
}
