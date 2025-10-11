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
import { SubscriptionsService } from './subscriptions.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  // 🔹 Create a new subscription
  @Post()
  async create(@Req() req, @Body() body: { planId: string; sectorId?: string }) {
    const user = req.user;
    const isOrgUser = !!user.orgId;

    return this.subscriptionsService.createSubscription({
      orgId: isOrgUser ? user.orgId : undefined,
      userId: isOrgUser ? undefined : user.id,
      planId: body.planId,
      sectorId: body.sectorId,
    });
  }

  // 🔹 List all subscriptions
  @Get()
  async findAll() {
    return this.subscriptionsService.findAll();
  }

  // 🔹 Get subscription by ID
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.subscriptionsService.findOne(id);
  }

  // 🔹 Check access for a sector
  @Get('check-access')
  async checkAccess(
    @Req() req,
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
}
