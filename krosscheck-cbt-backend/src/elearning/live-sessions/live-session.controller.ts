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
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/live-sessions')  // ← Changed to match pattern
export class LiveSessionController {
  constructor(private readonly liveSessionService: LiveSessionService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a new live session' })
  @ApiResponse({ status: 201, type: LiveSessionResponseDto })
  @Permissions('live_session:create', 'course:edit')
  async createLiveSession(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateLiveSessionDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.createLiveSession(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all live sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getLiveSessions(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: LiveSessionFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.getLiveSessions(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get live session by ID' })
  @ApiResponse({ status: 200, type: LiveSessionResponseDto })
  async getLiveSession(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.getLiveSession(id, userId, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update a live session' })
  @ApiResponse({ status: 200, type: LiveSessionResponseDto })
  @Permissions('live_session:update', 'course:edit')
  async updateLiveSession(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateLiveSessionDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.updateLiveSession(id, data, userId, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete a live session' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:delete', 'course:edit')
  async deleteLiveSession(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.liveSessionService.deleteLiveSession(id, orgId);
  }

  @Post(':id/register')
  @ApiOperation({ summary: 'Register for a live session' })
  @ApiResponse({ status: 201 })
  async registerForSession(
    @Param('orgId') orgId: string,  // ← Added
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
    @Param('orgId') orgId: string,  // ← Added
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
    @Param('orgId') orgId: string,  // ← Added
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
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.leaveSession(sessionId, userId);
  }

  @Get(':id/attendees')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get session attendees' })
  @ApiResponse({ status: 200, type: [SessionAttendeeResponseDto] })
  @Permissions('live_session:view_attendees', 'course:instructor')
  async getSessionAttendees(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    return this.liveSessionService.getSessionAttendees(sessionId, orgId);
  }

  @Put('attendees/:attendeeId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update attendee status' })
  @ApiResponse({ status: 200, type: SessionAttendeeResponseDto })
  @Permissions('live_session:update_attendance', 'course:instructor')
  async updateAttendeeStatus(
    @Param('orgId') orgId: string,  // ← Added
    @Param('attendeeId') attendeeId: string,
    @Body() data: UpdateAttendanceDto,
    @Req() req: any,
  ) {
    return this.liveSessionService.updateAttendeeStatus(attendeeId, data, orgId);
  }

  @Get(':id/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get session statistics' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:view_statistics', 'course:instructor')
  async getSessionStatistics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    return this.liveSessionService.getSessionStatistics(sessionId, orgId);
  }

  @Post('bulk-update')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Bulk update live sessions' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:update', 'course:edit')
  async bulkUpdate(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: BulkSessionUpdateDto,
    @Req() req: any,
  ) {
    return this.liveSessionService.bulkUpdate(data, orgId);
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming live sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getUpcomingSessions(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.getUpcomingSessions(userId, orgId);
  }

  @Get('past')
  @ApiOperation({ summary: 'Get past live sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getPastSessions(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.getPastSessions(userId, orgId);
  }

  @Get('my/sessions')
  @ApiOperation({ summary: 'Get current user sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getMySessions(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.getUserSessions(userId, orgId);
  }

  @Get('instructor/my-sessions')
  @ApiOperation({ summary: 'Get instructor sessions' })
  @ApiResponse({ status: 200, type: [LiveSessionResponseDto] })
  async getInstructorSessions(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.getInstructorSessions(userId, orgId);
  }

  @Get('platform/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get platform live session statistics' })
  @ApiResponse({ status: 200, type: LiveSessionStatisticsDto })
  @Permissions('live_session:view_statistics', 'platform:admin')
  async getPlatformStatistics(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: LiveSessionFilterDto,
    @Req() req: any,
  ) {
    return this.liveSessionService.getPlatformStatistics(filter, orgId);
  }

  @Post(':id/start')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Start a live session' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:start', 'course:instructor')
  async startSession(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.startSession(sessionId, userId, orgId);
  }

  @Post(':id/end')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'End a live session' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:end', 'course:instructor')
  async endSession(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.endSession(sessionId, userId, orgId);
  }

  @Post(':id/cancel')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Cancel a live session' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:cancel', 'course:instructor')
  async cancelSession(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Body() data: { reason?: string },
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.cancelSession(sessionId, userId, orgId, data.reason);
  }

  @Put(':id/recording')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update session recording URL' })
  @ApiResponse({ status: 200 })
  @Permissions('live_session:update', 'course:instructor')
  async updateRecording(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') sessionId: string,
    @Body() data: { recordingUrl: string },
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.liveSessionService.updateRecording(sessionId, data.recordingUrl, userId, orgId);
  }
}