import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LiveSessionService } from './live-session.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateLiveSessionDto,
  UpdateLiveSessionDto,
  RegisterForSessionDto,
  UpdateAttendanceDto,
  LiveSessionFilterDto,
  LiveSessionResponseDto,
  SessionAttendeeResponseDto,
  LiveSessionStatisticsDto,
  BulkSessionUpdateDto,
} from './dto/live-session.dto';

@ApiTags('live-sessions')
@ApiBearerAuth()
@Controller('live-sessions')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class LiveSessionController {
  constructor(private readonly liveSessionService: LiveSessionService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new live session' })
  @ApiResponse({ status: 201, type: LiveSessionResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:create', 'course:edit')
  async createLiveSession(
    @Body() data: CreateLiveSessionDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.createLiveSession(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all live sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getLiveSessions(
    @Query() filter: LiveSessionFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.getLiveSessions(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get live session by ID' })
  @ApiResponse({ status: 200, type: LiveSessionResponseDto })
  async getLiveSession(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.getLiveSession(id, userId, orgId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a live session' })
  @ApiResponse({ status: 200, type: LiveSessionResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:update', 'course:edit')
  async updateLiveSession(
    @Param('id') id: string,
    @Body() data: UpdateLiveSessionDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.updateLiveSession(id, data, userId, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a live session' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:delete', 'course:edit')
  async deleteLiveSession(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.liveSessionService.deleteLiveSession(id, orgId);
  }

  @Post(':id/register')
  @ApiOperation({ summary: 'Register for a live session' })
  @ApiResponse({ status: 201 })
  async registerForSession(
    @Param('id') sessionId: string,
    @Body() data: RegisterForSessionDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.registerForSession(sessionId, userId, data);
  }

  @Delete(':id/register')
  @ApiOperation({ summary: 'Cancel registration for a live session' })
  @ApiResponse({ status: 200 })
  async cancelRegistration(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.cancelRegistration(sessionId, userId);
  }

  @Post(':id/join')
  @ApiOperation({ summary: 'Join a live session' })
  @ApiResponse({ status: 200 })
  async joinSession(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.joinSession(sessionId, userId);
  }

  @Post(':id/leave')
  @ApiOperation({ summary: 'Leave a live session' })
  @ApiResponse({ status: 200 })
  async leaveSession(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.leaveSession(sessionId, userId);
  }

  @Get(':id/attendees')
  @ApiOperation({ summary: 'Get session attendees' })
  @ApiResponse({ status: 200, type: [SessionAttendeeResponseDto] })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:view_attendees', 'course:instructor')
  async getSessionAttendees(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.liveSessionService.getSessionAttendees(sessionId, orgId);
  }

  @Put('attendees/:attendeeId')
  @ApiOperation({ summary: 'Update attendee status' })
  @ApiResponse({ status: 200, type: SessionAttendeeResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:update_attendance', 'course:instructor')
  async updateAttendeeStatus(
    @Param('attendeeId') attendeeId: string,
    @Body() data: UpdateAttendanceDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.liveSessionService.updateAttendeeStatus(attendeeId, data, orgId);
  }

  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get session statistics' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:view_statistics', 'course:instructor')
  async getSessionStatistics(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.liveSessionService.getSessionStatistics(sessionId, orgId);
  }

  @Post('bulk-update')
  @ApiOperation({ summary: 'Bulk update live sessions' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:update', 'course:edit')
  async bulkUpdate(
    @Body() data: BulkSessionUpdateDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.liveSessionService.bulkUpdate(data, orgId);
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming live sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getUpcomingSessions(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.getUpcomingSessions(userId, orgId);
  }

  @Get('past')
  @ApiOperation({ summary: 'Get past live sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getPastSessions(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.getPastSessions(userId, orgId);
  }

  @Get('my/sessions')
  @ApiOperation({ summary: 'Get current user sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getMySessions(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.getUserSessions(userId, orgId);
  }

  @Get('instructor/my-sessions')
  @ApiOperation({ summary: 'Get instructor sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getInstructorSessions(@Req() req: any) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.getInstructorSessions(userId, orgId);
  }

  @Get('platform/statistics')
  @ApiOperation({ summary: 'Get platform live session statistics' })
  @ApiResponse({ status: 200, type: LiveSessionStatisticsDto })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:view_statistics', 'platform:admin')
  async getPlatformStatistics(
    @Query() filter: LiveSessionFilterDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.liveSessionService.getPlatformStatistics(filter, orgId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a live session' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:start', 'course:instructor')
  async startSession(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.startSession(sessionId, userId, orgId);
  }

  @Post(':id/end')
  @ApiOperation({ summary: 'End a live session' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:end', 'course:instructor')
  async endSession(
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.endSession(sessionId, userId, orgId);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a live session' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:cancel', 'course:instructor')
  async cancelSession(
    @Param('id') sessionId: string,
    @Body() data: { reason?: string },
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.cancelSession(sessionId, userId, orgId, data.reason);
  }

  @Put(':id/recording')
  @ApiOperation({ summary: 'Update session recording URL' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('live_session:update', 'course:instructor')
  async updateRecording(
    @Param('id') sessionId: string,
    @Body() data: { recordingUrl: string },
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.liveSessionService.updateRecording(sessionId, data.recordingUrl, userId, orgId);
  }
}