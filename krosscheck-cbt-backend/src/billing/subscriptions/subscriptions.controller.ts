import {
    Controller,
    Post,
    Body,
    Req,
    UseGuards,
    Get,
    Param,
    Query,
} from '@nestjs/common';
import { SubscriptionResponse, SubscriptionsService } from './subscriptions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
    constructor(private readonly subscriptionsService: SubscriptionsService) { }

    // 🔹 Create a new subscription
    // 🔹 Create a new subscription
    @Post()
    async create(
        @Req() req: any,
        @Body() body: { planId: string; sectorId?: string }
    ): Promise<SubscriptionResponse> { // 👈 Now TypeScript knows this type
        const user = req.user;
        const isOrgUser = !!user.orgId;

        return this.subscriptionsService.createSubscription({
            orgId: isOrgUser ? user.orgId : undefined,
            userId: isOrgUser ? undefined : user.id,
            planId: body.planId,
            sectorId: body.sectorId,
        });
    }

    // 🔹 List all subscriptions (admin only)
    @Get()
    async findAll() {
        return this.subscriptionsService.findAll();
    }

    // 🔹 Get subscription by ID
    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.subscriptionsService.findOne(id);
    }

    // 🔹 Check access for a sector (enhanced response)
    @Get('check-access')
    async checkAccess(
        @Req() req: any,
        @Query('sectorId') sectorId: string,
    ) {
        const user = req.user;
        const isOrgUser = !!user.orgId;

        return this.subscriptionsService.checkAccess({
            orgId: isOrgUser ? user.orgId : undefined,
            userId: isOrgUser ? undefined : user.id,
            sectorId,
        });
    }

    // 🔹 NEW: Get user's active subscriptions
    @Get('user/active')
    async getUserSubscriptions(@Req() req: any) {
        const user = req.user;
        const isOrgUser = !!user.orgId;

        return this.subscriptionsService.getUserSubscriptions(
            isOrgUser ? undefined : user.id,
            isOrgUser ? user.orgId : undefined
        );
    }

    // 🔹 NEW: Get recommended plan for a sector
    @Get('recommendation/:sectorId')
    async getRecommendedPlan(@Param('sectorId') sectorId: string) {
        return this.subscriptionsService.getRecommendedPlan(sectorId);
    }
}