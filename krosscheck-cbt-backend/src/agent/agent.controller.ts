// src/agent/agent.controller.ts

import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  UseGuards,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentCommissionService } from './agent-commission.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AgentGuard } from './guards/agent.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CurrentAgent } from './decorators/agent.decorator';
import { ApplyAgentDto } from './dto/apply-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';

@Controller('agents')
export class AgentController {
  constructor(
    private agentService: AgentService,
    private commissionService: AgentCommissionService,
  ) {}

  /**
   * Apply to become an agent
   */
  @Post('apply')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async apply(@CurrentUser('id') userId: string, @Body() dto: ApplyAgentDto) {
    return this.agentService.applyAsAgent(userId, dto);
  }

  /**
   * Get my agent profile
   */
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser('id') userId: string) {
    return this.agentService.getMyAgentProfile(userId);
  }

  /**
   * Update my agent profile
   */
  @Patch('profile')
  @UseGuards(JwtAuthGuard, AgentGuard)
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAgentDto
  ) {
    return this.agentService.updateMyAgentProfile(userId, dto);
  }

  /**
   * Cancel my agent application
   */
  @Delete('application')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async cancelApplication(@CurrentUser('id') userId: string) {
    return this.agentService.cancelMyApplication(userId);
  }

  /**
   * Get my commissions
   */
  @Get('commissions')
  @UseGuards(JwtAuthGuard, AgentGuard)
  async getCommissions(
    @CurrentAgent('userId') agentId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('service') service?: string,
  ) {
    return this.commissionService.getAgentCommissions(agentId, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      service,
    });
  }

  /**
   * Get commission summary
   */
  @Get('commissions/summary')
  @UseGuards(JwtAuthGuard, AgentGuard)
  async getCommissionSummary(@CurrentAgent('userId') agentId: string) {
    return this.commissionService.getCommissionSummary(agentId);
  }

  /**
   * Get my sales history
   */
  @Get('sales')
  @UseGuards(JwtAuthGuard, AgentGuard)
  async getSales(
    @CurrentAgent('userId') agentId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('service') service?: string,
  ) {
    return this.commissionService.getAgentSales(agentId, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      service,
    });
  }

  /**
   * Get agent analytics
   */
  @Get('analytics')
  @UseGuards(JwtAuthGuard, AgentGuard)
  async getAnalytics(
    @CurrentAgent('userId') agentId: string,
    @Query('period') period?: 'day' | 'week' | 'month' | 'year',
  ) {
    return this.commissionService.getAgentAnalytics(agentId, period);
  }
}