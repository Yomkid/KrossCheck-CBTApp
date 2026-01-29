// src/billing/subscriptions/subscriptions.controller.ts
import { Controller, Post, Body, Req } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post()
  async create(@Body() body: { planId: string }, @Req() req) {
    const orgId = req.user.orgId; // assuming your auth middleware attaches org
    return this.subscriptionsService.createSubscription(orgId, body.planId);
  }
}
