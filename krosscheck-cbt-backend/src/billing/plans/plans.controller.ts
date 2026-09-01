// plans.controller.ts

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  PlansService,
} from './plans.service';

import {
  CreatePlanDto,
  UpdatePlanDto,
} from './dto/plan.dto';

import {
  JwtAuthGuard,
} from '../../auth/guards/jwt-auth.guard';

@Controller('plans')
export class PlansController {
  constructor(
    private readonly plansService:
      PlansService,
  ) {}

  // ============================================================
  // CREATE
  // ============================================================

  @Post()
  @UseGuards(
    JwtAuthGuard,
  )
  create(
    @Body()
    createPlanDto:
      CreatePlanDto,
  ) {
    return this.plansService.createPlan(
      createPlanDto,
    );
  }

  // ============================================================
  // LIST / FILTER
  //
  // IMPORTANT:
  // No default isActive=true here.
  //
  // GET /plans
  // = all plans
  //
  // GET /plans?isActive=true
  // = active only
  //
  // GET /plans?productKey=CBT_SECTOR_ACCESS&isActive=true
  // = sector plans
  // ============================================================

  @Get()
  findAll(
    @Query('productKey')
    productKey?: string,

    @Query('isActive')
    isActive?: string,

    @Query('billingCycle')
    billingCycle?: string,
  ) {
    return this.plansService.findAll({
      productKey,

      isActive:
        isActive === undefined
          ? undefined
          : isActive === 'true',

      billingCycle,
    });
  }

  // ============================================================
  // PUBLIC ACTIVE
  // ============================================================

  @Get('public/active')
  findActivePlans() {
    return this.plansService.findActivePlans();
  }

  // ============================================================
  // CODE
  // ============================================================

  @Get('code/:code')
  findByCode(
    @Param('code')
    code: string,
  ) {
    return this.plansService.findByCode(
      code,
    );
  }

  // ============================================================
  // GET ONE
  // ============================================================

  @Get(':id')
  findOne(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,
  ) {
    return this.plansService.findOne(
      id,
    );
  }

  // ============================================================
  // UPDATE
  // ============================================================

  @Patch(':id')
  @UseGuards(
    JwtAuthGuard,
  )
  update(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,

    @Body()
    updatePlanDto:
      UpdatePlanDto,
  ) {
    return this.plansService.update(
      id,
      updatePlanDto,
    );
  }

  // ============================================================
  // STATUS
  // ============================================================

  @Patch(':id/status')
  @UseGuards(
    JwtAuthGuard,
  )
  toggleStatus(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,

    @Body()
    body: {
      isActive: boolean;
    },
  ) {
    return this.plansService.toggleStatus(
      id,
      body.isActive,
    );
  }

  // ============================================================
  // DELETE
  // ============================================================

  @Delete(':id')
  @UseGuards(
    JwtAuthGuard,
  )
  @HttpCode(
    HttpStatus.NO_CONTENT,
  )
  async remove(
    @Param(
      'id',
      ParseUUIDPipe,
    )
    id: string,
  ) {
    await this.plansService.remove(
      id,
    );
  }
}