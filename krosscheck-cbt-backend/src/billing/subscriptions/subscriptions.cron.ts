import { Controller, Post, Body } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post()
  create(@Body() body: { orgId: string; planId: string; sectorId?: string }) {
    return this.subscriptionsService.createSubscription(
      body.orgId,
      body.planId,
      body.sectorId,
    );
  }
}
