import { Controller, Post, Req, Body } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';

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
