import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { JambService } from './jamb.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@Controller('jamb')
export class JambController {
  constructor(private readonly jamb: JambService) {}

  @UseGuards(JwtAuthGuard)
  @Post('initiate')
  initiate(@Body() dto, @Req() req) {
    return this.jamb.initiatePurchase(dto, req.user);
  }

  @Post('webhook')
  async webhook(@Body() body) {
    await this.jamb.handlePaymentWebhook(body);
    return { status: 'ok' }; // prevents payment gateway retries
  }
}
