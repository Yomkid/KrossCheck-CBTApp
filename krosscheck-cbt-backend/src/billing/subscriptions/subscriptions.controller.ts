import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard'; // or your auth guard

@UseGuards(JwtAuthGuard)
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post()
  async create(@Req() req, @Body() body: { planId: string; sectorId?: string }) {
    const user = req.user; // from JWT
    const isOrgUser = !!user.orgId;

    return this.subscriptionsService.createSubscription({
      orgId: isOrgUser ? user.orgId : undefined,
      userId: isOrgUser ? undefined : user.id,
      planId: body.planId,
      sectorId: body.sectorId,
    });
  }
}
