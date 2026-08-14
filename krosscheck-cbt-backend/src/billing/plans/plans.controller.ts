// backend: plans.controller.ts
import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus
} from '@nestjs/common';
import { PlansService } from './plans.service';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';

@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) { }

  // CREATE
  @Post()
  @UseGuards(JwtAuthGuard)
  // @Roles('ADMIN', 'SUPER_ADMIN')
  create(@Body() createPlanDto: CreatePlanDto) {
    return this.plansService.createPlan(createPlanDto);
  }

  // READ - All plans (with filters)
  // @Get()
  // findAll(
  //   @Query('isActive') isActive?: string,
  //   @Query('billingCycle') billingCycle?: string,
  // ) {
  //   const filters: any = {};
  //   if (isActive !== undefined) filters.isActive = isActive === 'true';
  //   if (billingCycle) filters.billingCycle = billingCycle;

  //   return this.plansService.findAll(filters);
  // }

  @Get()
  findAll(
    @Query('productKey') productKey?: string, @Query('isActive') isActive?: string,
    @Query('billingCycle') billingCycle?: string,
  ) {
    return this.plansService.findAll({
      productKey,
      isActive: isActive === undefined ? true : isActive === 'true',
      billingCycle,
    });
  }

  // READ - Single plan by ID
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.plansService.findOne(id);
  }

  // READ - Plan by code
  @Get('code/:code')
  findByCode(@Param('code') code: string) {
    return this.plansService.findByCode(code);
  }

  // READ - Active plans only (public)
  @Get('public/active')
  findActivePlans() {
    return this.plansService.findActivePlans();
  }

  // UPDATE
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  // @Roles('ADMIN', 'SUPER_ADMIN')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePlanDto: UpdatePlanDto,
  ) {
    return this.plansService.update(id, updatePlanDto);
  }

  // UPDATE - Status only
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  // @Roles('ADMIN', 'SUPER_ADMIN')
  @HttpCode(HttpStatus.OK)
  toggleStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.plansService.toggleStatus(id, body.isActive);
  }

  // DELETE
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  // @Roles('ADMIN', 'SUPER_ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.plansService.remove(id);
  }
}