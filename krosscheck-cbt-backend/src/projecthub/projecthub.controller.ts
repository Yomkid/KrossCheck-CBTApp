import { SYSTEM_ADMIN_PERMISSION } from '../config/system-permissions.config';
// /src/projecthub/projecthub.controller.ts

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
    UnauthorizedException,
    ForbiddenException,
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
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { UpdateHubSettingsDto } from './dto/settings.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Controller('projecthub')
export class ProjecthubController {
    constructor(
        private readonly projecthubService: ProjecthubService,
        private readonly prisma: PrismaService
    ) { }

    // ============================================================
    // 🔓 PUBLIC ENDPOINTS - No Authentication Required
    // ============================================================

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

    /** Get reviews for a creator (public) */
    @Get('creators/:id/reviews')
    getCreatorReviews(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.projecthubService.getCreatorReviews(id, page, limit);
    }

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

    @Post('projects/:id/feature')
    @UseGuards(JwtAuthGuard)
    purchaseFeatured(@Param('id', ParseUUIDPipe) id: string, @Body('days') days: number, @Req() req: any) {
        return this.projecthubService.purchaseFeaturedPlacement(req.user.id, id, days);
    }

    @Get('creator/featured')
    @UseGuards(JwtAuthGuard)
    getMyFeatured(@Req() req: any) {
        return this.projecthubService.getMyFeaturedPlacements(req.user.id);
    }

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

    /**
     * 🔓 Browse open requests - PUBLIC but with limited info
     * Shows request details but NOT bid information for non-authenticated users
     */
    @Get('requests/feed')
    getOpenRequests(@Query() query: RequestQueryDto, @Req() req: any) {
        const userId = req.user?.id || null;
        return this.projecthubService.getOpenRequests(userId, query);
    }

    // ============================================================
    // 🔐 AUTHENTICATED ENDPOINTS - JWT Required
    // Creator-only actions rely on JwtAuthGuard + the service-level
    // requireVerifiedCreator()/ownership checks — NOT PermissionsGuard.
    // Creator status is a global, per-user fact (HubCreatorProfile has
    // no orgId), while PermissionsGuard checks org-scoped RBAC roles.
    // Gating creator actions on org permissions meant a creator who
    // wasn't also an org Admin somewhere got 403'd on their own routes.
    // ============================================================

    /** Create your creator profile (once per user) */
    @Post('creator/profile')
    @UseGuards(JwtAuthGuard)
    createCreatorProfile(
        @Body() dto: CreateCreatorProfileDto,
        @Req() req: any,
    ) {
        const userId = req.user.id;
        return this.projecthubService.createCreatorProfile(userId, dto, req);
    }

    /** Get your own creator profile */
    @Get('creator/profile/me')
    @UseGuards(JwtAuthGuard)
    getMyCreatorProfile(@Req() req: any) {
        return this.projecthubService.getCreatorProfile(req.user.id);
    }

    /** Update your creator profile */
    @Put('creator/profile')
    @UseGuards(JwtAuthGuard)
    updateCreatorProfile(
        @Body() dto: UpdateCreatorProfileDto,
        @Req() req: any,
    ) {
        return this.projecthubService.updateCreatorProfile(req.user.id, dto, req);
    }

    /** Submit verification samples */
    @Post('creator/verification/submit')
    @UseGuards(JwtAuthGuard)
    submitVerification(@Body() dto: SubmitVerificationDto, @Req() req: any) {
        return this.projecthubService.submitVerification(req.user.id, dto, req);
    }

    // ============================================================
    // 🛡️ PLATFORM ADMIN ENDPOINTS - RBAC-gated (legitimately org/system scoped)
    // ============================================================

    /** [ADMIN] List pending verifications */
    @Get('admin/verifications')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('ADMIN_PROJECTHUB_MANAGE_VERIFICATIONS')
    getPendingVerifications(
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.projecthubService.getPendingVerifications(page, limit);
    }

    /** [ADMIN] Approve or reject a creator's verification */
    @Patch('admin/verifications/:creatorId/review')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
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

    /** [ADMIN] Get ProjectHub platform settings */
    @Get('admin/settings')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_SETTINGS')
    getSettings() {
        return this.projecthubService.getSettings();
    }

    /** [ADMIN] Update ProjectHub platform settings */
    @Put('admin/settings')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_SETTINGS')
    updateSettings(@Body() dto: UpdateHubSettingsDto, @Req() req: any) {
        return this.projecthubService.updateSettings(dto, req.user.id);
    }

    // In your admin controller
    @Get('admin/dashboard/stats')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_SETTINGS')
    async getAdminStats(@Req() req: any) {
        const stats = await this.projecthubService.getAdminStats();
        return {
            success: true,
            data: stats,
            timestamp: new Date().toISOString()
        };
    }

    // In your admin controller
    @Get('admin/analytics')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_SETTINGS')
    async getAnalytics(
        @Req() req: any,
        @Query('timeframe') timeframe: '7d' | '30d' | '90d' | '1y' | 'all' = '30d',
    ) {
        const analytics = await this.projecthubService.getAnalytics(timeframe);
        return {
            success: true,
            data: analytics,
            timeframe,
            timestamp: new Date().toISOString(),
        };
    }

    // ============================================================
    // 🎨 CREATOR ACTIONS — gated by requireVerifiedCreator() inside
    // the service, not by RBAC. See note above.
    // ============================================================

    /** [CREATOR] Create a new project listing */
    @Post('projects')
    @UseGuards(JwtAuthGuard)
    createProject(@Body() dto: CreateProjectDto, @Req() req: any) {
        return this.projecthubService.createProject(req.user.id, dto, req);
    }

    /** [CREATOR] Update project details */
    @Put('projects/:id')
    @UseGuards(JwtAuthGuard)
    updateProject(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateProjectDto,
        @Req() req: any,
    ) {
        return this.projecthubService.updateProject(req.user.id, id, dto, req);
    }

    /** [CREATOR] Publish or unpublish a project */
    @Patch('projects/:id/publish')
    @UseGuards(JwtAuthGuard)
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
    @UseGuards(JwtAuthGuard)
    getMyProjects(
        @Query('status') status?: ProjectHubStatus,
        @Req() req?: any,
    ) {
        return this.projecthubService.getMyProjects(req.user.id, status);
    }

    /** [System admin or verified creator] Create a topic idea */
    @Post('topics')
    @UseGuards(JwtAuthGuard)
    createTopic(@Body() dto: CreateTopicDto, @Req() req: any) {
        return this.projecthubService.createTopic(req.user.id, dto, req);
    }

    /** [BUYER] Post a new custom project request */
    @Post('requests')
    @UseGuards(JwtAuthGuard)
    createRequest(@Body() dto: CreateRequestDto, @Req() req: any) {
        return this.projecthubService.createRequest(req.user.id, dto, req);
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

    /** [VERIFIED CREATOR] Submit a bid on an open request */
    @Post('bids')
    @UseGuards(JwtAuthGuard)
    submitBid(@Body() dto: CreateBidDto, @Req() req: any) {
        return this.projecthubService.submitBid(req.user.id, dto, req);
    }

    /** [CREATOR] Update a pending bid */
    @Put('bids/:id')
    @UseGuards(JwtAuthGuard)
    updateBid(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateBidDto,
        @Req() req: any,
    ) {
        return this.projecthubService.updateBid(req.user.id, id, dto, req);
    }

    /** [CREATOR] Withdraw a pending bid */
    @Patch('bids/:id/withdraw')
    @UseGuards(JwtAuthGuard)
    withdrawBid(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
        return this.projecthubService.withdrawBid(req.user.id, id, req);
    }

    /** [BUYER] Accept a bid — creates the order */
    @Post('bids/accept')
    @UseGuards(JwtAuthGuard)
    acceptBid(@Body() dto: AcceptBidDto, @Req() req: any) {
        return this.projecthubService.acceptBid(req.user.id, dto, req);
    }

    /** [BUYER] Buy a ready-made project from the store */
    @Post('orders/buy')
    @UseGuards(JwtAuthGuard)
    buyProject(@Body() dto: BuyProjectDto, @Req() req: any) {
        return this.projecthubService.buyProject(req.user.id, dto, req);
    }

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

    /** Buyer dashboard stats */
    @Get('dashboard/buyer')
    @UseGuards(JwtAuthGuard)
    getBuyerDashboard(@Req() req: any) {
        return this.projecthubService.getBuyerDashboard(req.user.id);
    }

    /** [CREATOR] Creator dashboard stats — gated by having a creator
     *  profile (service throws NotFoundException if none exists), not
     *  by an org-scoped RBAC permission. */
    @Get('dashboard/creator')
    @UseGuards(JwtAuthGuard)
    getCreatorDashboard(@Req() req: any) {
        return this.projecthubService.getCreatorDashboard(req.user.id);
    }

    // ============================================================
    // 🛡️ PLATFORM FINANCIALS - RBAC-gated (platform-wide, admin only)
    // ============================================================

    @Get('admin/payments/dashboard')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_DASHBOARDS')
    async getAdminPaymentDashboard() {
        return this.projecthubService.getAdminPaymentDashboard();
    }

    /** [ADMIN] Check for (and optionally fix) HubPayments missing wallet credits.
     *  Pass ?apply=true to actually credit wallets — omit it for a dry-run report. */
    @Post('admin/payments/reconcile')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @Permissions('PROJECTHUB_MANAGE_DISPUTES')
    async reconcilePayments(@Query('apply') apply: string, @Req() req: any) {
        return this.projecthubService.reconcilePayments(apply === 'true', req.user.id);
    }


    // ─────────────────────────────────────────────────────────────
    // CREATOR MANAGEMENT
    // ─────────────────────────────────────────────────────────────

    @Get('admin/creators')
    @UseGuards(JwtAuthGuard)
    async adminListCreators(@Query() query: any, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminListCreators(query);
    }

    @Get('admin/creators/:id')
    @UseGuards(JwtAuthGuard)
    async adminGetCreator(@Param('id') id: string, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminGetCreator(id);
    }

    @Put('admin/creators/:id')
    @UseGuards(JwtAuthGuard)
    async adminUpdateCreator(
        @Param('id') id: string,
        @Body() dto: any,
        @Req() req: any,
    ) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminUpdateCreator(id, dto, req.user.id, req);
    }

    @Delete('admin/creators/:id')
    @UseGuards(JwtAuthGuard)
    async adminDeleteCreator(@Param('id') id: string, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminDeleteCreator(id, req.user.id, req);
    }

    // ─────────────────────────────────────────────────────────────
    // PROJECT MANAGEMENT
    // ─────────────────────────────────────────────────────────────

    @Get('admin/projects')
    @UseGuards(JwtAuthGuard)
    async adminListProjects(@Query() query: any, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminListProjects(query);
    }

    @Get('admin/projects/:id')
    @UseGuards(JwtAuthGuard)
    async adminGetProject(@Param('id') id: string, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminGetProject(id);
    }

    @Put('admin/projects/:id')
    @UseGuards(JwtAuthGuard)
    async adminUpdateProject(
        @Param('id') id: string,
        @Body() dto: any,
        @Req() req: any,
    ) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminUpdateProject(id, dto, req.user.id, req);
    }

    @Delete('admin/projects/:id')
    @UseGuards(JwtAuthGuard)
    async adminDeleteProject(@Param('id') id: string, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminDeleteProject(id, req.user.id, req);
    }

    // ─────────────────────────────────────────────────────────────
    // REQUEST MANAGEMENT
    // ─────────────────────────────────────────────────────────────

    @Get('admin/requests')
    @UseGuards(JwtAuthGuard)
    async adminListRequests(@Query() query: any, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminListRequests(query);
    }

    @Get('admin/requests/:id')
    @UseGuards(JwtAuthGuard)
    async adminGetRequest(@Param('id') id: string, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminGetRequest(id);
    }

    @Put('admin/requests/:id')
    @UseGuards(JwtAuthGuard)
    async adminUpdateRequest(
        @Param('id') id: string,
        @Body() dto: any,
        @Req() req: any,
    ) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminUpdateRequest(id, dto, req.user.id, req);
    }

    @Delete('admin/requests/:id')
    @UseGuards(JwtAuthGuard)
    async adminDeleteRequest(@Param('id') id: string, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminDeleteRequest(id, req.user.id, req);
    }

    // ─────────────────────────────────────────────────────────────
    // USER MANAGEMENT
    // ─────────────────────────────────────────────────────────────

    @Get('admin/users')
    @UseGuards(JwtAuthGuard)
    async adminListUsers(@Query() query: any, @Req() req: any) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminListUsers(query);
    }

    @Patch('admin/users/:id/toggle')
    @UseGuards(JwtAuthGuard)
    async adminToggleUserStatus(
        @Param('id') id: string,
        @Body('isActive') isActive: boolean,
        @Req() req: any,
    ) {
        await this.requireAdmin(req.user.id);
        return this.projecthubService.adminToggleUserStatus(id, isActive, req.user.id, req);
    }

    // ─────────────────────────────────────────────────────────────
    // HELPER
    // ─────────────────────────────────────────────────────────────

    private async requireAdmin(userId: string) {
        const membership = await this.prisma.membership.findFirst({
            where: {
                userId,
                status: 'ACTIVE',
                org: { isSystem: true },
            },
            include: {
                org: true,
                role: {
                    include: {
                        rolePermissions: {
                            include: { permission: true },
                        },
                    },
                },
            },
        });

        const isSystemAdmin = Boolean(
            membership &&
            membership.role &&
            membership.org?.id === membership.orgId &&
            membership.org?.isSystem === true &&
            membership.role.orgId === membership.orgId &&
            membership.role.rolePermissions.some(
                (rp) =>
                    rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
                    rp.permission.orgId === null,
            ),
        );

        if (!isSystemAdmin) {
            throw new ForbiddenException('Admin access required.');
        }
    }

    @Get('settings/public')
    getPublicSettings() {
        return this.projecthubService.getPublicSettings();
    }
}