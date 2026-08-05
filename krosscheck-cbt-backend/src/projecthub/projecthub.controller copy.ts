import {
    Controller,
    Get,
    Post,
    Put,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
    Req,
    ParseUUIDPipe,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { ProjecthubService } from './projecthub.service';
import {
    CreateCreatorProfileDto,
    UpdateCreatorProfileDto,
    SubmitVerificationDto,
    ReviewVerificationDto,
} from './dto/creator.dto';
import {
    CreateProjectDto,
    UpdateProjectDto,
    ProjectQueryDto,
    PublishProjectDto,
} from './dto/project.dto';
import {
    CreateTopicDto,
    TopicQueryDto,
    CreateRequestDto,
    RequestQueryDto,
    CreateBidDto,
    UpdateBidDto,
    AcceptBidDto,
    BuyProjectDto,
    RequestRevisionDto,
    ApproveDeliveryDto,
    OrderQueryDto,
    SubmitDeliverableDto,
    CreateMilestoneDto,
    CompleteMilestoneDto,
    CreateDisputeDto,
    ResolveDisputeDto,
    CreateReviewDto,
    InitiatePaymentDto,
    VerifyPaymentDto,
    SendProjectMessageDto,
} from './dto/request-bid-order.dto';
import { ProjectHubStatus } from '../types/projecthub.types';

// NOTE: Replace these with your actual auth guard imports
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
// import { RolesGuard } from 'src/auth/guards/roles.guard';
// import { Roles } from 'src/auth/decorators/roles.decorator';
// import { GetUser } from 'src/auth/decorators/get-user.decorator';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('projecthub')
export class ProjecthubController {
    constructor(private readonly projecthubService: ProjecthubService) { }

    // ─────────────────────────────────────────────────────────────
    // CREATOR PROFILE
    // ─────────────────────────────────────────────────────────────

    /** Create your creator profile (once per user) */
    @Post('creator/profile')
    @UseGuards(JwtAuthGuard)  // Uncomment when you have auth guards
    createCreatorProfile(
        @Body() dto: CreateCreatorProfileDto,
        @Req() req: any,
    ) {
        const userId = req.user.id; // adjust to your auth decorator
        return this.projecthubService.createCreatorProfile(userId, dto, req);
    }

    /** Get your own creator profile */
    @Get('creator/profile/me')
    @UseGuards(JwtAuthGuard)  // Uncomment when you have auth guards
    getMyCreatorProfile(@Req() req: any) {
        return this.projecthubService.getCreatorProfile(req.user.id);
    }

    /** Update your creator profile */
    @Put('creator/profile')
    @UseGuards(JwtAuthGuard)  // Uncomment when you have auth guards
    updateCreatorProfile(
        @Body() dto: UpdateCreatorProfileDto,
        @Req() req: any,
    ) {
        return this.projecthubService.updateCreatorProfile(req.user.id, dto, req);
    }

    /** List all verified creators (public marketplace) */
    @Get('creators')
    listCreators(
        @Query('search') search?: string,
        @Query('track') track?: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.projecthubService.listCreators({ search, track, page, limit });
    }

    /** Get a specific creator's public profile */
    @Get('creators/:id')
    getCreatorById(@Param('id', ParseUUIDPipe) id: string) {
        return this.projecthubService.getCreatorProfileById(id);
    }

    // ─────────────────────────────────────────────────────────────
    // CREATOR VERIFICATION
    // ─────────────────────────────────────────────────────────────

    /** Submit verification samples */
    @Post('creator/verification/submit')
    @UseGuards(JwtAuthGuard)  // Uncomment when you have auth guards
    submitVerification(@Body() dto: SubmitVerificationDto, @Req() req: any) {
        return this.projecthubService.submitVerification(req.user.id, dto, req);
    }

    /** [ADMIN] List pending verifications */
    @Get('admin/verifications')
    @UseGuards(JwtAuthGuard)
    getPendingVerifications(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.projecthubService.getPendingVerifications(page, limit);
    }

    /** [ADMIN] Approve or reject a creator's verification */
    @Patch('admin/verifications/:creatorId/review')
    @UseGuards(PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_VERIFICATIONS')
    reviewVerification(
        @Param('creatorId', ParseUUIDPipe) creatorId: string,
        @Body() dto: ReviewVerificationDto,
        @Req() req: any,
    ) {
        return this.projecthubService.reviewVerification(
            req.user.id,
            creatorId,
            dto,
            req,
        );
    }

    // ─────────────────────────────────────────────────────────────
    // MARKETPLACE — PROJECT STORE
    // ─────────────────────────────────────────────────────────────

    /** List published projects (public marketplace) */
    @Get('projects')
    getProjects(@Query() query: ProjectQueryDto) {
        return this.projecthubService.getProjects(query);
    }

    /** Get a single published project */
    @Get('projects/:id')
    getProjectById(@Param('id', ParseUUIDPipe) id: string) {
        return this.projecthubService.getProjectById(id);
    }

    /** [CREATOR] Create a new project listing */
    @Post('projects')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_CREATE_PROJECTS')
    createProject(@Body() dto: CreateProjectDto, @Req() req: any) {
        return this.projecthubService.createProject(req.user.id, dto, req);
    }

    /** [CREATOR] Update project details */
    @Put('projects/:id')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_UPDATE_PROJECTS')
    updateProject(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateProjectDto,
        @Req() req: any,
    ) {
        return this.projecthubService.updateProject(req.user.id, id, dto, req);
    }

    /** [CREATOR] Publish or unpublish a project */
    @Patch('projects/:id/publish')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_PUBLISH_PROJECTS')
    publishProject(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: PublishProjectDto,
        @Req() req: any,
    ) {
        return this.projecthubService.publishProject(
            req.user.id,
            id,
            dto.publish,
            req,
        );
    }

    /** [CREATOR] Get my own project listings */
    @Get('projects/mine/list')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_VIEW_OWN_PROJECTS')
    getMyProjects(
        @Query('status') status?: ProjectHubStatus,
        @Req() req?: any,
    ) {
        return this.projecthubService.getMyProjects(req.user.id, status);
    }

    // ─────────────────────────────────────────────────────────────
    // TOPIC IDEAS HUB
    // ─────────────────────────────────────────────────────────────

    /** List topics (public) */
    @Get('topics')
    getTopics(@Query() query: TopicQueryDto) {
        return this.projecthubService.getTopics(query);
    }

    /** Get a topic with its linked projects */
    @Get('topics/:id')
    getTopicById(@Param('id', ParseUUIDPipe) id: string) {
        return this.projecthubService.getTopicById(id);
    }

    /** [ADMIN or CREATOR] Create a topic idea */
    @Post('topics')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_CREATE_TOPICS')
    createTopic(@Body() dto: CreateTopicDto, @Req() req: any) {
        return this.projecthubService.createTopic(req.user.id, dto, req);
    }

    // ─────────────────────────────────────────────────────────────
    // JOB BOARD — OPEN REQUESTS
    // ─────────────────────────────────────────────────────────────

    /** [BUYER] Post a new custom project request */
    @Post('requests')
    @UseGuards(JwtAuthGuard)
    createRequest(@Body() dto: CreateRequestDto, @Req() req: any) {
        return this.projecthubService.createRequest(req.user.id, dto, req);
    }

    /** [VERIFIED CREATOR] Browse open requests */
    @Get('requests/feed')
    @UseGuards(JwtAuthGuard)
    getOpenRequests(@Query() query: RequestQueryDto, @Req() req: any) {
        return this.projecthubService.getOpenRequests(req.user.id, query);
    }

    /** [BUYER] Get my posted requests */
    @Get('requests/mine')
    @UseGuards(JwtAuthGuard)
    getMyRequests(@Query('status') status?: string, @Req() req?: any) {
        return this.projecthubService.getMyRequests(req.user.id, status);
    }

    /** Get a specific request (with bids for owner, own bid for creator) */
    @Get('requests/:id')
    @UseGuards(JwtAuthGuard)
    getRequestById(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: any,
    ) {
        return this.projecthubService.getRequestById(id, req.user.id);
    }

    /** [BUYER] Cancel an open request */
    @Patch('requests/:id/cancel')
    @UseGuards(JwtAuthGuard)
    cancelRequest(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: any,
    ) {
        return this.projecthubService.cancelRequest(req.user.id, id, req);
    }

    // ─────────────────────────────────────────────────────────────
    // BIDS
    // ─────────────────────────────────────────────────────────────

    /** [VERIFIED CREATOR] Submit a bid on an open request */
    @Post('bids')
    @UseGuards(JwtAuthGuard)
    submitBid(@Body() dto: CreateBidDto, @Req() req: any) {
        return this.projecthubService.submitBid(req.user.id, dto, req);
    }

    /** [CREATOR] Update a pending bid */
    @Put('bids/:id')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_UPDATE_BIDS')
    updateBid(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateBidDto,
        @Req() req: any,
    ) {
        return this.projecthubService.updateBid(req.user.id, id, dto, req);
    }

    /** [CREATOR] Withdraw a pending bid */
    @Patch('bids/:id/withdraw')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_WITHDRAW_BIDS')
    withdrawBid(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
        return this.projecthubService.withdrawBid(req.user.id, id, req);
    }

    /** [BUYER] Accept a bid — creates the order */
    @Post('bids/accept')
    @UseGuards(JwtAuthGuard)
    acceptBid(@Body() dto: AcceptBidDto, @Req() req: any) {
        return this.projecthubService.acceptBid(req.user.id, dto, req);
    }

    // ─────────────────────────────────────────────────────────────
    // DIRECT PURCHASE (STORE)
    // ─────────────────────────────────────────────────────────────

    /** [BUYER] Buy a ready-made project from the store */
    @Post('orders/buy')
    @UseGuards(JwtAuthGuard)
    buyProject(@Body() dto: BuyProjectDto, @Req() req: any) {
        return this.projecthubService.buyProject(req.user.id, dto, req);
    }

    // ─────────────────────────────────────────────────────────────
    // PAYMENTS & ESCROW
    // ─────────────────────────────────────────────────────────────

    /** [BUYER] Initiate escrow payment for an order */
    @Post('payments/initiate')
    @UseGuards(JwtAuthGuard)
    initiatePayment(@Body() dto: InitiatePaymentDto, @Req() req: any) {
        return this.projecthubService.initiatePayment(req.user.id, dto, req);
    }

    /** [BUYER] Verify payment after Paystack callback */
    @Post('payments/verify')
    @UseGuards(JwtAuthGuard)
    verifyPayment(@Body() dto: VerifyPaymentDto, @Req() req: any) {
        return this.projecthubService.confirmPayment(req.user.id, dto, req);
    }

    // ─────────────────────────────────────────────────────────────
    // ORDERS
    // ─────────────────────────────────────────────────────────────

    /** Get all my orders (as buyer or creator) */
    @Get('orders')
    @UseGuards(JwtAuthGuard)
    getMyOrders(@Query() query: OrderQueryDto, @Req() req: any) {
        return this.projecthubService.getMyOrders(req.user.id, query);
    }

    /** Get a specific order */
    @Get('orders/:id')
    @UseGuards(JwtAuthGuard)
    getOrderById(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: any,
    ) {
        return this.projecthubService.getOrderById(id, req.user.id);
    }

    // ─────────────────────────────────────────────────────────────
    // DELIVERABLES & MILESTONES
    // ─────────────────────────────────────────────────────────────

    /** [CREATOR] Submit deliverables for an order */
    @Post('orders/:id/deliverables')
    @UseGuards(JwtAuthGuard)
    submitDeliverable(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SubmitDeliverableDto,
        @Req() req: any,
    ) {
        return this.projecthubService.submitDeliverable(req.user.id, id, dto, req);
    }

    /** [BUYER] Request revisions on submitted work */
    @Post('orders/:id/revisions')
    @UseGuards(JwtAuthGuard)
    requestRevision(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: RequestRevisionDto,
        @Req() req: any,
    ) {
        return this.projecthubService.requestRevision(req.user.id, id, dto, req);
    }

    /** [BUYER] Approve delivery and release escrow */
    @Post('orders/:id/approve')
    @UseGuards(JwtAuthGuard)
    approveDelivery(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: ApproveDeliveryDto,
        @Req() req: any,
    ) {
        return this.projecthubService.approveDelivery(req.user.id, id, dto, req);
    }

    /** Add a milestone to an order */
    @Post('orders/:id/milestones')
    @UseGuards(JwtAuthGuard)
    createMilestone(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: CreateMilestoneDto,
        @Req() req: any,
    ) {
        return this.projecthubService.createMilestone(req.user.id, id, dto, req);
    }

    /** [CREATOR] Mark a milestone as complete */
    @Patch('orders/:id/milestones/:milestoneId/complete')
    @UseGuards(JwtAuthGuard)
    completeMilestone(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('milestoneId', ParseUUIDPipe) milestoneId: string,
        @Body() dto: CompleteMilestoneDto,
        @Req() req: any,
    ) {
        return this.projecthubService.completeMilestone(
            req.user.id,
            id,
            milestoneId,
            dto,
            req,
        );
    }

    // ─────────────────────────────────────────────────────────────
    // PROJECT ROOM (IN-PLATFORM CHAT)
    // ─────────────────────────────────────────────────────────────

    /** Send a message in an order's private project room */
    @Post('orders/:id/messages')
    @UseGuards(JwtAuthGuard)
    sendMessage(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SendProjectMessageDto,
        @Req() req: any,
    ) {
        return this.projecthubService.sendProjectMessage(req.user.id, id, dto, req);
    }

    /** Get all messages in an order's project room */
    @Get('orders/:id/messages')
    @UseGuards(JwtAuthGuard)
    getMessages(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: any,
    ) {
        return this.projecthubService.getProjectMessages(req.user.id, id);
    }

    // ─────────────────────────────────────────────────────────────
    // DISPUTES
    // ─────────────────────────────────────────────────────────────

    /** [BUYER] Raise a dispute on an active order */
    @Post('orders/:id/disputes')
    @UseGuards(JwtAuthGuard)
    createDispute(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: CreateDisputeDto,
        @Req() req: any,
    ) {
        return this.projecthubService.createDispute(req.user.id, id, dto, req);
    }

    /** [ADMIN] List open disputes */
    @Get('admin/disputes')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_DISPUTES')
    getOpenDisputes(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.projecthubService.getOpenDisputes(page, limit);
    }

    /** [ADMIN] Resolve a dispute */
    @Patch('admin/disputes/:id/resolve')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_DISPUTES')
    resolveDispute(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: ResolveDisputeDto,
        @Req() req: any,
    ) {
        return this.projecthubService.resolveDispute(req.user.id, id, dto, req);
    }

    // ─────────────────────────────────────────────────────────────
    // REVIEWS
    // ─────────────────────────────────────────────────────────────

    /** [BUYER] Leave a review after order completion */
    @Post('orders/:id/reviews')
    @UseGuards(JwtAuthGuard)
    createReview(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: CreateReviewDto,
        @Req() req: any,
    ) {
        return this.projecthubService.createReview(req.user.id, id, dto, req);
    }

    /** Get reviews for a creator */
    @Get('creators/:id/reviews')
    getCreatorReviews(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.projecthubService.getCreatorReviews(id, page, limit);
    }

    // ─────────────────────────────────────────────────────────────
    // DASHBOARDS
    // ─────────────────────────────────────────────────────────────

    /** Buyer dashboard stats */
    @Get('dashboard/buyer')
    @UseGuards(JwtAuthGuard)
    getBuyerDashboard(@Req() req: any) {
        return this.projecthubService.getBuyerDashboard(req.user.id);
    }

    /** Creator dashboard stats */
    @Get('dashboard/creator')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_DASHBOARDS')
    getCreatorDashboard(@Req() req: any) {
        return this.projecthubService.getCreatorDashboard(req.user.id);
    }
}
