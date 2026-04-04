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
import { DiscussionService } from './discussion.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateDiscussionForumDto,
  CreateDiscussionThreadDto,
  CreateDiscussionReplyDto,
  UpdateDiscussionThreadDto,
  UpdateDiscussionReplyDto,
  DiscussionFilterDto,
  VoteDto,
  DiscussionForumResponseDto,
  DiscussionThreadResponseDto,
  DiscussionReplyResponseDto,
} from './dto/discussion.dto';

@ApiTags('discussions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/discussions')  // ← Changed to match pattern
export class DiscussionController {
  constructor(private readonly discussionService: DiscussionService) {}

  // Forum endpoints
  @Post('forums')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a discussion forum' })
  @ApiResponse({ status: 201, type: DiscussionForumResponseDto })
  @Permissions('discussion:create_forum', 'course:edit')
  async createForum(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateDiscussionForumDto,
    @Req() req: any,
  ) {
    return this.discussionService.createForum(data, orgId);
  }

  @Get('forums')
  @ApiOperation({ summary: 'Get all discussion forums' })
  @ApiResponse({ status: 200, type: [DiscussionForumResponseDto] })
  async getForums(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: DiscussionFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getForums(filter, userId, orgId);
  }

  @Get('forums/:id')
  @ApiOperation({ summary: 'Get forum by ID' })
  @ApiResponse({ status: 200, type: DiscussionForumResponseDto })
  async getForum(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getForum(id, userId);
  }

  // Thread endpoints
  @Post('forums/:forumId/threads')
  @ApiOperation({ summary: 'Create a discussion thread' })
  @ApiResponse({ status: 201, type: DiscussionThreadResponseDto })
  async createThread(
    @Param('orgId') orgId: string,  // ← Added
    @Param('forumId') forumId: string,
    @Body() data: CreateDiscussionThreadDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.createThread(forumId, userId, data);
  }

  @Get('threads')
  @ApiOperation({ summary: 'Get all discussion threads' })
  @ApiResponse({ status: 200, type: [DiscussionThreadResponseDto] })
  async getThreads(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: DiscussionFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getThreads(filter, userId, orgId);
  }

  @Get('threads/:id')
  @ApiOperation({ summary: 'Get thread by ID' })
  @ApiResponse({ status: 200, type: DiscussionThreadResponseDto })
  async getThread(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getThread(id, userId);
  }

  @Put('threads/:id')
  @ApiOperation({ summary: 'Update a discussion thread' })
  @ApiResponse({ status: 200, type: DiscussionThreadResponseDto })
  async updateThread(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateDiscussionThreadDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.updateThread(id, userId, data);
  }

  @Delete('threads/:id')
  @ApiOperation({ summary: 'Delete a discussion thread' })
  @ApiResponse({ status: 200 })
  async deleteThread(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.deleteThread(id, userId);
  }

  @Post('threads/:threadId/replies')
  @ApiOperation({ summary: 'Create a reply to a thread' })
  @ApiResponse({ status: 201, type: DiscussionReplyResponseDto })
  async createReply(
    @Param('orgId') orgId: string,  // ← Added
    @Param('threadId') threadId: string,
    @Body() data: CreateDiscussionReplyDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.createReply(threadId, userId, data);
  }

  @Get('threads/:threadId/replies')
  @ApiOperation({ summary: 'Get all replies for a thread' })
  @ApiResponse({ status: 200, type: [DiscussionReplyResponseDto] })
  async getThreadReplies(
    @Param('orgId') orgId: string,  // ← Added
    @Param('threadId') threadId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getThreadReplies(threadId, userId);
  }

  @Put('replies/:id')
  @ApiOperation({ summary: 'Update a reply' })
  @ApiResponse({ status: 200, type: DiscussionReplyResponseDto })
  async updateReply(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateDiscussionReplyDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.updateReply(id, userId, data);
  }

  @Delete('replies/:id')
  @ApiOperation({ summary: 'Delete a reply' })
  @ApiResponse({ status: 200 })
  async deleteReply(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.deleteReply(id, userId);
  }

  // Voting
  @Post('threads/:id/vote')
  @ApiOperation({ summary: 'Vote on a thread' })
  @ApiResponse({ status: 200 })
  async voteThread(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') threadId: string,
    @Body() data: VoteDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.voteThread(threadId, userId, data.voteType);
  }

  @Post('replies/:id/vote')
  @ApiOperation({ summary: 'Vote on a reply' })
  @ApiResponse({ status: 200 })
  async voteReply(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') replyId: string,
    @Body() data: VoteDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.voteReply(replyId, userId, data.voteType);
  }

  @Delete('threads/:id/vote')
  @ApiOperation({ summary: 'Remove vote from thread' })
  @ApiResponse({ status: 200 })
  async removeThreadVote(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') threadId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.removeThreadVote(threadId, userId);
  }

  @Delete('replies/:id/vote')
  @ApiOperation({ summary: 'Remove vote from reply' })
  @ApiResponse({ status: 200 })
  async removeReplyVote(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') replyId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.removeReplyVote(replyId, userId);
  }

  // Search
  @Get('search')
  @ApiOperation({ summary: 'Search discussions' })
  @ApiResponse({ status: 200 })
  async searchDiscussions(
    @Param('orgId') orgId: string,  // ← Added
    @Query('q') query: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.searchDiscussions(query, userId, orgId);
  }

  // User discussions
  @Get('my/threads')
  @ApiOperation({ summary: 'Get current user threads' })
  @ApiResponse({ status: 200, type: [DiscussionThreadResponseDto] })
  async getMyThreads(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getUserThreads(userId);
  }

  @Get('my/replies')
  @ApiOperation({ summary: 'Get current user replies' })
  @ApiResponse({ status: 200, type: [DiscussionReplyResponseDto] })
  async getMyReplies(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.discussionService.getUserReplies(userId);
  }
}