import {
    Controller,
    Post,
    Body,
    Req,
    UseGuards,
    Get,
    Param,
    Query,
    BadRequestException,
    UnauthorizedException,
} from '@nestjs/common';
import { SubscriptionResponse, SubscriptionsService } from './subscriptions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';



@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
    constructor(private readonly subscriptionsService: SubscriptionsService) { }

    private getAuthenticatedUserId(
        req: any,
    ): string {
        const userId =
            req.user?.id ||
            req.user?.userId ||
            req.user?.sub;

        if (!userId) {
            throw new UnauthorizedException(
                'Authenticated user could not be resolved',
            );
        }

        return userId;
    }

    // ==========================================
    // ⚡ CRITICAL: Route Order Matters!
    // Specific routes MUST come BEFORE dynamic routes like :id
    // ==========================================

    // 🔹 Create a new subscription
    @Post()
    async create(
        @Req() req: any,
        @Body() body: { planId: string; sectorId?: string; subscriptionType?: 'user' | 'org' }
    ): Promise<SubscriptionResponse> {
        const user = req.user;

        // 🔥 FIX: Let the client specify subscription type, don't auto-decide based on org membership
        let orgId: string | undefined = undefined;
        let userId: string | undefined = undefined;

        if (body.subscriptionType === 'org') {
            // Organization subscription - requires user to have org context
            if (!user.orgId) {
                throw new BadRequestException('Organization context required for org subscriptions');
            }
            orgId = user.orgId;
            // For org subscriptions, sectorId should be null (org-wide features)
            if (body.sectorId) {
                throw new BadRequestException('Organization subscriptions cannot be sector-specific');
            }
        } else {
            // User subscription (default) - always use userId
            userId = user.id;
            // User subscriptions can be sector-specific or general
        }

        console.log('🎯 Creating subscription:', {
            type: body.subscriptionType || 'user',
            userId,
            orgId,
            sectorId: body.sectorId,
            planId: body.planId
        });

        return this.subscriptionsService.createSubscription({
            orgId,
            userId,
            planId: body.planId,
            sectorId: body.sectorId,
        });
    }

    // 🔹 Check access for a sector - MUST BE BEFORE :id ROUTE
    @Get('check-access')
    async checkAccess(
        @Req() req: any,
        @Query('sectorId') sectorId: string,
    ) {
        console.log('🔍 [CHECK-ACCESS] Route hit', {
            sectorId,
            userId: req.user?.id,
            orgId: req.user?.orgId
        });

        if (!sectorId) {
            throw new BadRequestException('sectorId query parameter is required');
        }

        const user = req.user;

        // 🔥 FIX: Always pass both userId AND orgId for access checking
        // The service will handle the priority logic
        const result = await this.subscriptionsService.checkAccess({
            orgId: user.orgId,  // Pass orgId if user has one
            userId: user.id,    // Always pass userId
            sectorId,
        });

        console.log('✅ [CHECK-ACCESS] Result:', result);
        return result;
    }

    // 🔹 Get user's active subscriptions - MUST BE BEFORE :id ROUTE
    @Get('user/active')
    async getUserSubscriptions(@Req() req: any) {
        console.log('📋 [USER/ACTIVE] Route hit', {
            userId: req.user?.id,
            orgId: req.user?.orgId
        });

        const user = req.user;

        // 🔥 FIX: Always pass both userId AND orgId
        // The service returns separate lists for user vs org subscriptions
        return this.subscriptionsService.getUserSubscriptions(
            user.id,      // Always pass userId
            user.orgId    // Pass orgId if available
        );
    }

    // 🔹 Get user's personal subscriptions only
    @Get('user/personal')
    async getUserPersonalSubscriptions(@Req() req: any) {
        console.log('📋 [USER/PERSONAL] Route hit', { userId: req.user?.id });

        const result = await this.subscriptionsService.getUserSubscriptions(
            req.user.id,  // Only userId
            undefined     // No orgId - only personal subscriptions
        );

        return result.userSubscriptions; // Return only personal subscriptions
    }

    // 🔹 Get organization subscriptions (for org members)
    @Get('org/subscriptions')
    async getOrgSubscriptions(@Req() req: any) {
        console.log('📋 [ORG/SUBSCRIPTIONS] Route hit', {
            userId: req.user?.id,
            orgId: req.user?.orgId
        });

        if (!req.user.orgId) {
            throw new BadRequestException('Organization context required');
        }

        const result = await this.subscriptionsService.getUserSubscriptions(
            req.user.id,   // Pass userId for membership verification
            req.user.orgId // Pass orgId for org subscriptions
        );

        return result.orgSubscriptions; // Return only org subscriptions
    }

    // 🔹 Get recommended plan for a sector - MUST BE BEFORE :id ROUTE
    @Get('recommendation/:sectorId')
    async getRecommendedPlan(@Param('sectorId') sectorId: string) {
        console.log('💡 [RECOMMENDATION] Route hit', { sectorId });
        return this.subscriptionsService.getRecommendedPlan(sectorId);
    }

    // 🔹 Debug endpoint - check user subscription status
    @Get('user/status/:sectorId')
    async getUserSubscriptionStatus(
        @Req() req: any,
        @Param('sectorId') sectorId: string
    ) {
        console.log('🐛 [DEBUG] User status check', {
            sectorId,
            userId: req.user?.id,
            orgId: req.user?.orgId
        });

        const user = req.user;

        const subscriptions = await this.subscriptionsService.getUserSubscriptions(
            user.id,    // Always pass userId
            user.orgId  // Pass orgId if available
        );

        const access = await this.subscriptionsService.checkAccess({
            orgId: user.orgId,  // Pass orgId if available
            userId: user.id,    // Always pass userId
            sectorId,
        });

        return {
            userId: user.id,
            orgId: user.orgId,
            sectorId,
            subscriptions: subscriptions, // Now returns structured response
            accessCheck: access,
            debugInfo: {
                hasUserSubscriptions: subscriptions.userSubscriptions.length > 0,
                hasOrgSubscriptions: subscriptions.orgSubscriptions.length > 0,
                userSubscriptionStatuses: subscriptions.userSubscriptions.map(s => ({
                    id: s.id,
                    planCode: s.plan.code,
                    sectorId: s.sectorId,
                    status: s.status,
                    endDate: s.endDate,
                    type: 'USER'
                })),
                orgSubscriptionStatuses: subscriptions.orgSubscriptions.map(s => ({
                    id: s.id,
                    planCode: s.plan.code,
                    sectorId: s.sectorId,
                    status: s.status,
                    endDate: s.endDate,
                    type: 'ORG'
                }))
            }
        };
    }

    // 🔹 List all subscriptions (admin only) - MUST BE BEFORE :id ROUTE
    @Get('all')
    async findAll() {
        console.log('📋 [ALL] Fetching all subscriptions');
        return this.subscriptionsService.findAll();
    }

    @Post('subscribe')
    async subscribeToPlan(@Req() req, @Body() body: { planId: string; resourceType?: string; resourceId?: string }) {
        const user = req.user;
        return this.subscriptionsService.subscribeToProductPlan({
            userId: user.orgId ? undefined : user.id,
            orgId: user.orgId,
            planId: body.planId,
            resourceType: body.resourceType,
            resourceId: body.resourceId,
        });
    }

    // subscriptions.controller.ts
    @Get('mine')
    getMine(@Req() req) {
        return this.subscriptionsService.getUserSubscriptions(req.user.id, req.user.orgId);
    }


    @Get('admin/billing/overview')
    async getAdminBillingOverview() {
        return this.subscriptionsService.getAdminBillingOverview();
    }


    // ==========================================
    // ADMIN - SUBSCRIBERS
    // ==========================================

    @Get('admin/billing/subscribers')
    async getAdminSubscribers(
        @Query('search')
        search?: string,

        @Query('type')
        type?: 'user' | 'org',

        @Query('status')
        status?: string,

        @Query('page')
        page?: string,

        @Query('limit')
        limit?: string,
    ) {
        return this.subscriptionsService.getAdminSubscribers({
            search,
            type,
            status,

            page:
                page
                    ? Number(page)
                    : 1,

            limit:
                limit
                    ? Number(limit)
                    : 20,
        });
    }


    // ==========================================
    // ADMIN - SUBSCRIPTIONS
    // ==========================================

    @Get('admin/billing/subscriptions')
    async getAdminSubscriptions(
        @Query('search')
        search?: string,

        @Query('status')
        status?: string,

        @Query('planId')
        planId?: string,

        @Query('productId')
        productId?: string,

        @Query('type')
        type?: 'user' | 'org',

        @Query('expiringSoon')
        expiringSoon?: string,

        @Query('page')
        page?: string,

        @Query('limit')
        limit?: string,
    ) {
        return this.subscriptionsService.getAdminSubscriptions({
            search,
            status,
            planId,
            productId,
            type,

            expiringSoon:
                expiringSoon ===
                'true',

            page:
                page
                    ? Number(page)
                    : 1,

            limit:
                limit
                    ? Number(limit)
                    : 20,
        });
    }


    // ==========================================
    // ADMIN BILLING - INVOICES
    // ==========================================

    @Get('admin/billing/invoices')
    async getAdminInvoices(
        @Query('search')
        search?: string,

        @Query('status')
        status?: string,

        @Query('planId')
        planId?: string,

        @Query('productId')
        productId?: string,

        @Query('type')
        type?: 'user' | 'org',

        @Query('page')
        page?: string,

        @Query('limit')
        limit?: string,
    ) {
        return this.subscriptionsService.getAdminInvoices({
            search,
            status,
            planId,
            productId,
            type,

            page:
                page
                    ? Number(page)
                    : 1,

            limit:
                limit
                    ? Number(limit)
                    : 20,
        });
    }


    // ==========================================
    // ADMIN BILLING - INVOICE DETAIL
    // ==========================================

    @Get('admin/billing/invoices/:id')
    async getAdminInvoiceById(
        @Param('id')
        id: string,
    ) {
        return this.subscriptionsService.getAdminInvoiceById(
            id,
        );
    }


    // ==========================================
    // ADMIN BILLING - PAYMENTS
    // ==========================================

    @Get('admin/billing/payments')
    async getAdminPayments(
        @Query('search')
        search?: string,

        @Query('status')
        status?: string,

        @Query('method')
        method?: string,

        @Query('type')
        type?: 'user' | 'org',

        @Query('page')
        page?: string,

        @Query('limit')
        limit?: string,
    ) {
        return this.subscriptionsService.getAdminPayments({
            search,
            status,
            method,
            type,

            page:
                page
                    ? Number(page)
                    : 1,

            limit:
                limit
                    ? Number(limit)
                    : 20,
        });
    }


    // ==========================================
    // ADMIN BILLING - PAYMENT DETAIL
    // ==========================================

    @Get('admin/billing/payments/:id')
    async getAdminPaymentById(
        @Param('id')
        id: string,
    ) {
        return this.subscriptionsService.getAdminPaymentById(
            id,
        );
    }




    // ==========================================
    // ADMIN - EXTEND SUBSCRIPTION
    // ==========================================


    // ==========================================
    // ADMIN BILLING - SUBSCRIPTION DETAIL
    // ==========================================

    @Get('admin/billing/subscriptions/:id')
    async getAdminSubscriptionDetail(
        @Param('id')
        id: string,
    ) {
        return this.subscriptionsService.getAdminSubscriptionDetail(
            id,
        );
    }


    // ==========================================
    // ADMIN BILLING - CANCEL
    // ==========================================

    @Post('admin/billing/subscriptions/:id/cancel')
    async adminCancelSubscription(
        @Param('id')
        id: string,

        @Body()
        body: {
            reason?: string;
        },

        @Req()
        req: any,
    ) {
        return this.subscriptionsService.adminCancelSubscription(
            id,

            {
                reason:
                    body.reason,
            },

            {
                adminUserId:
                    this.getAuthenticatedUserId(
                        req,
                    ),

                ipAddress:
                    req.ip,

                userAgent:
                    req.headers?.[
                    'user-agent'
                    ],
            },
        );
    }


    // ==========================================
    // ADMIN BILLING - EXTEND
    // ==========================================

    // ==========================================
    // ADMIN BILLING - EXTEND
    // ==========================================

    @Post('admin/billing/subscriptions/:id/extend')
    async adminExtendSubscription(
        @Param('id')
        id: string,

        @Body()
        body: {
            days: number;
            reason?: string;
        },

        @Req()
        req: any,
    ) {
        return this.subscriptionsService.adminExtendSubscription(
            id,

            Number(
                body.days,
            ),

            {
                reason:
                    body.reason,
            },

            {
                adminUserId:
                    this.getAuthenticatedUserId(
                        req,
                    ),

                ipAddress:
                    req.ip,

                userAgent:
                    req.headers?.[
                    'user-agent'
                    ],
            },
        );
    }


    // ==========================================
    // ADMIN BILLING - RECONCILE
    // ==========================================

    @Post('admin/billing/subscriptions/:id/reconcile')
    async adminReconcileSubscription(
        @Param('id')
        id: string,

        @Body()
        body: {
            reason?: string;
        },

        @Req()
        req: any,
    ) {
        return this.subscriptionsService.adminReconcileSubscription(
            id,

            {
                reason:
                    body.reason,
            },

            {
                adminUserId:
                    this.getAuthenticatedUserId(
                        req,
                    ),

                ipAddress:
                    req.ip,

                userAgent:
                    req.headers?.[
                    'user-agent'
                    ],
            },
        );
    }


    @Get('admin/billing/subscribers/:type/:id')
    async getAdminSubscriberDetail(
        @Param('type')
        type: 'user' | 'org',

        @Param('id')
        id: string,
    ) {
        return this.subscriptionsService.getAdminSubscriberDetail(
            type,
            id,
        );
    }

    // ==========================================
    // ⚠️ DYNAMIC ROUTE - MUST BE LAST!
    // This catches anything that doesn't match above routes
    // ==========================================

    // 🔹 Get subscription by ID - MUST BE LAST
    @Get(':id')
    async findOne(@Param('id') id: string) {
        console.log('🔍 [GET BY ID] Route hit', { id });

        // Prevent accidental matches
        const commonPaths = ['check-access', 'user', 'recommendation', 'all', 'org'];
        if (commonPaths.includes(id)) {
            throw new BadRequestException('Invalid subscription ID');
        }

        return this.subscriptionsService.findOne(id);
    }

}