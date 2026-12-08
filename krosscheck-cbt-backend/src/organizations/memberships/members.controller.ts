import { Controller, Get, Param, UseGuards, Req, Patch, Body, Delete, Post } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MembershipsService } from './memberships.service';
import { UpdateMemberRoleDto } from '../dto/update-member-role';

@Controller('orgs/:orgId/members')
export class MembersController {
  constructor(private members: MembershipsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async list(@Param('orgId') orgId: string, @Req() req: any) {
    return this.members.listMembers(orgId, req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':memberId/role')
  async changeRole(@Param('orgId') orgId: string, @Param('memberId') memberId: string, @Body() dto: UpdateMemberRoleDto, @Req() req: any) {
    return this.members.changeMemberRole(orgId, req.user.id, memberId, dto.roleId, req);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':memberId')
  async remove(@Param('orgId') orgId: string, @Param('memberId') memberId: string, @Req() req: any) {
    return this.members.removeMember(orgId, req.user.id, memberId, req);
  }

  @UseGuards(JwtAuthGuard)
  @Post('leave')
  async leave(@Param('orgId') orgId: string, @Req() req: any) {
    return this.members.leaveOrg(orgId, req.user.id, req);
  }
}
