import { Controller, Post, Get, Body } from '@nestjs/common';
import { PlansService } from './plans.service';

@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Post()
  create(@Body() body: { name: string; code: string; price: number; billingCycle: string; description?: string }) {
    return this.plansService.createPlan(body);
  }

  @Get()
  findAll() {
    return this.plansService.findAll();
  }
}
